// Plain-language notes for inaccuracies, mistakes and blunders, built from the engine's lines.
//
// A note has two parts: what the move did wrong (the problem) and what the better move does. Both
// come from playing the engine's lines out to their payoff — the point where material has settled —
// rather than from the first move alone, so a note can say "the pawn takes your rook as it promotes"
// instead of "you lose your pawn". Every claim in a note is something the line shows. When there's
// no material in it and no plan that stands out, the note falls back to what the better move does on the
// board; when that says nothing either, it gives the line ("Stockfish prefers…") and no reason.
import { Chess, type Move, type PieceSymbol, type Square } from "chess.js";
import { landed } from "./chess960";
import { attackedBy, list, moveFacts } from "./move-facts";
import { compareFor, features, joinReasons, pieceMaterial, type Theme } from "./positional";
import { bestCapture, describeMotif, isBackRankMate, isDefended, motifOf, NAME, passTurn, VALUE } from "./tactics";
import type { PositionEval, Side } from "./types";

export type Explanation = {
  /** The whole note. */
  text: string;
  /** Its first part: what the move did wrong. Shorter, for beginners and for "why was this a problem". */
  problem: string;
  theme: Theme;
};

const COLOR: Record<Side, string> = { w: "White", b: "Black" };
const other = (s: Side): Side => (s === "w" ? "b" : "w");
const MAX_LINE = 12;

/** Plays UCI moves from a FEN. Stops quietly at the first illegal move. */
function play(fen: string, uci: string[], max = MAX_LINE): Move[] {
  const c = new Chess(fen);
  const out: Move[] = [];
  for (const u of uci.slice(0, max)) {
    try {
      out.push(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }));
    } catch {
      break;
    }
  }
  return out;
}

/** "17…hxg2 18.cxd4 gxf1=N": moves in SAN with move numbers. */
export function formatLine(moves: Move[]) {
  return moves
    .map((m, i) => {
      const n = Number(m.before.split(" ")[5]);
      return m.color === "w" ? `${n}.${m.san}` : i === 0 ? `${n}…${m.san}` : m.san;
    })
    .join(" ");
}

const moveName = (m: Move) => formatLine([m]);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The squares a fork hits, or the pinned / skewered pieces. */
function motifSquares(m: NonNullable<ReturnType<typeof motifOf>>): Square[] {
  if (m.kind === "fork") return m.targets.map((t) => t.square);
  if (m.kind === "pin") return [m.pinned.square];
  return [m.front.square];
}

// ---- Material along a line -----------------------------------------------------------------------

export type Payoff = {
  /** `side`'s material change from the start of the line to the payoff point (pawns). */
  balance: number;
  /** The line up to and including the payoff point. */
  moves: Move[];
  /** Pieces `side` lost and took on the way, with equal ones cancelled out. */
  lost: PieceSymbol[];
  won: PieceSymbol[];
};

function materialOf(fen: string, side: Side) {
  let total = 0;
  for (const ch of fen.split(" ")[0]) {
    const p = ch.toLowerCase() as PieceSymbol;
    if (!(p in VALUE)) continue;
    total += (ch !== p) === (side === "w") ? VALUE[p] : -VALUE[p];
  }
  return total;
}

const WINDOW = 8; // plies: deeper in a line the engine's moves say less about this one

/**
 * Where a line pays off for `side`, in direction `dir` (-1: what it loses, +1: what it wins). Only
 * settled points count — where the next move isn't a capture, so a trade isn't cut in half — from
 * ply `from` on (1 skips the move itself, so its own capture doesn't hide the reply). Of those in
 * the first few moves, it takes the earliest that gets most of the way to the line's extreme.
 */
export function payoff(fen: string, line: Move[], side: Side, dir: 1 | -1, from = 0): Payoff | null {
  if (!line.length) return null;
  const start = materialOf(fen, side);
  const bal = line.map((m) => materialOf(m.after, side) - start);
  const settled = (k: number) => (k === line.length - 1 ? !line[k].captured || !!line[k - 1]?.captured : !line[k + 1].captured);
  const ks: number[] = [];
  for (let k = from; k < Math.min(line.length, WINDOW); k++) if (settled(k)) ks.push(k);
  if (!ks.length) return null;
  const extreme = Math.max(...ks.map((k) => dir * bal[k]));
  if (extreme < 1) return null;
  if (dir * bal[ks.at(-1)!] < 1) return null; // a gain (or loss) that's undone by the end of the window isn't one
  const at = ks.find((k) => dir * bal[k] >= Math.max(1, 0.6 * extreme))!;
  const moves = line.slice(0, at + 1);
  // Count captures. A promoted piece that gets taken counts as the pawn it was.
  const promoted = new Set<string>();
  let lost: PieceSymbol[] = [];
  let won: PieceSymbol[] = [];
  for (const m of moves) {
    if (m.captured) {
      const piece = promoted.has(m.to) ? "p" : m.captured;
      promoted.delete(m.to);
      (m.color === side ? won : lost).push(piece);
    }
    if (m.promotion) {
      promoted.add(m.to);
      if (m.color === side) won.push(m.promotion); // your new piece counts as one won
    }
  }
  [lost, won] = cancel(lost, won);
  return { balance: bal[at], moves, lost, won };
}

/** Removes pieces of equal value from both lists (a knight for a bishop is an even trade). */
function cancel(a: PieceSymbol[], b: PieceSymbol[]): [PieceSymbol[], PieceSymbol[]] {
  const x = [...a].sort((p, q) => VALUE[q] - VALUE[p]);
  const y = [...b].sort((p, q) => VALUE[q] - VALUE[p]);
  for (let i = 0; i < x.length; i++) {
    const j = y.findIndex((p) => VALUE[p] === VALUE[x[i]]);
    if (j >= 0) {
      x.splice(i--, 1);
      y.splice(j, 1);
    }
  }
  return [x, y];
}

const COUNT = ["", "a", "two", "three", "four", "five"];
/** "a pawn", "two pawns", "your rook and a pawn", "your queen, knight and bishop". */
export function pieces(ps: PieceSymbol[], owner = "") {
  const groups = new Map<PieceSymbol, number>();
  for (const p of [...ps].sort((a, b) => VALUE[b] - VALUE[a])) groups.set(p, (groups.get(p) ?? 0) + 1);
  const words = [...groups].map(([p, n]) => (n > 1 ? `${COUNT[n] ?? n} ${NAME[p]}s` : p === "p" ? "a pawn" : NAME[p]));
  const [first] = [...groups];
  // The first piece takes the owner ("your rook") or an article ("a rook"); the ones after it share it.
  if (first && first[1] === 1 && first[0] !== "p") words[0] = `${owner || "a"} ${words[0]}`;
  for (let i = 1; i < words.length; i++) if (!/^(a |two|three|four|five|\d)/.test(words[i]) && !owner) words[i] = `a ${words[i]}`;
  return words.length <= 1 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
}

/** The piece their pawn became, when it's still there at the end and `side` didn't get one too. */
export function newQueen(p: Payoff, side: Side): PieceSymbol | undefined {
  if (p.moves.some((m) => m.promotion && m.color === side)) return undefined;
  const i = p.moves.findIndex((m) => m.promotion);
  if (i < 0) return undefined;
  let at = p.moves[i].to;
  for (const m of p.moves.slice(i + 1)) {
    if (m.color === side && m.captured && m.to === at) return undefined;
    if (m.color !== side && m.from === at) at = m.to;
  }
  return p.moves[i].promotion;
}

/** What `side` comes out with: "you lose a pawn", "you've given a rook for a bishop", "White's pawn becomes a queen". */
function lossWords(p: Payoff, side: Side) {
  const queen = newQueen(p, side);
  if (queen) return `${COLOR[other(side)]}'s pawn becomes a ${NAME[queen]}`;
  if (!p.lost.length) {
    const n = Math.round(-p.balance);
    return `you're about ${n === 1 ? "a pawn's" : `${n} pawns'`} worth down`;
  }
  return p.won.length ? `you've given ${pieces(p.lost, "your")} for ${pieces(p.won)}` : `you lose ${pieces(p.lost, "your")}`;
}

/** What `side` wins: "wins the queen for a knight", "wins a pawn". */
function gainWords(p: Payoff, them: Side) {
  const what = p.lost.length === 0 ? pieces(p.won, "the") : pieces(p.won, `${COLOR[them]}'s`);
  return p.lost.length ? `wins ${what} for ${pieces(p.lost)}` : `wins ${what}`;
}

// ---- Small searches and board facts ---------------------------------------------------------------

/** A forced mate in one or two for the side to move, trying checks only. Null if none. */
export function mateInTwo(fen: string): Move[] | null {
  const c = new Chess(fen);
  const checks = c.moves({ verbose: true }).filter((m) => m.san.includes("+") || m.san.includes("#"));
  for (const a of checks) if (a.san.includes("#")) return [a];
  for (const a of checks) {
    c.move(a);
    const replies = c.moves({ verbose: true });
    let line: Move[] | null = replies.length ? [] : null;
    for (const b of replies) {
      c.move(b);
      const mate = c.moves({ verbose: true }).find((m) => m.san.includes("#"));
      c.undo();
      if (!mate) {
        line = null;
        break;
      }
      if (!line!.length) line = [a, b, mate];
    }
    c.undo();
    if (line && line.length) return line;
  }
  return null;
}

/**
 * The capture that looks free but walks into mate: after `fen` (the opponent's move), a capture
 * of a piece worth 3+ by the side to move, which the engine didn't choose, that allows a mate in
 * one or two.
 */
function poisonedCapture(fen: string, engineMove?: string): { take: Move; mate: Move[] } | null {
  const c = new Chess(fen);
  const takes = c
    .moves({ verbose: true })
    .filter((m) => m.captured && VALUE[m.captured] >= 3 && m.lan !== engineMove)
    // Tempting: it wins material outright, or nothing can take back.
    .filter((m) => VALUE[m.captured!] > VALUE[m.piece] || !new Chess(m.after).isAttacked(m.to, other(m.color as Side)))
    .sort((a, b) => VALUE[b.captured!] - VALUE[a.captured!])
    .slice(0, 3);
  for (const take of takes) {
    const mate = mateInTwo(take.after);
    if (mate) return { take, mate };
  }
  return null;
}

/**
 * Squares the opponent's line needs that the piece now on `from` attacks in `fen`. A square where the
 * line captured something only counts if that piece is still there to defend.
 */
function covers(fen: string, from: Square, keys: { square: Square; captured?: PieceSymbol }[]) {
  const c = new Chess(fen);
  const piece = c.get(from);
  if (!piece) return [];
  const ok = keys.filter((k) => {
    if (k.square === from || !c.attackers(k.square, piece.color).includes(from)) return false;
    if (!k.captured) return true;
    const there = c.get(k.square);
    return !!there && there.color === piece.color && there.type === k.captured;
  });
  return [...new Set(ok.map((k) => k.square))];
}

const kingSquare = (fen: string, side: Side) => new Chess(fen).board().flat().find((s) => s && s.type === "k" && s.color === side)?.square;
const dist = (a: Square, b: Square) => Math.max(Math.abs(a.charCodeAt(0) - b.charCodeAt(0)), Math.abs(Number(a[1]) - Number(b[1])));

/** Pawns in front of `side`'s king (the files around it, one or two ranks ahead). */
function kingCover(fen: string, side: Side) {
  const k = kingSquare(fen, side);
  if (!k) return 0;
  const c = new Chess(fen);
  const f0 = k.charCodeAt(0) - 97;
  const r0 = Number(k[1]);
  const fwd = side === "w" ? 1 : -1;
  let n = 0;
  for (let f = f0 - 1; f <= f0 + 1; f++)
    for (const d of [1, 2]) {
      const r = r0 + d * fwd;
      if (f < 0 || f > 7 || r < 1 || r > 8) continue;
      const p = c.get(`${"abcdefgh"[f]}${r}` as Square);
      if (p && p.type === "p" && p.color === side) n++;
    }
  return n;
}

// ---- The note --------------------------------------------------------------------------------------

export type ExplainInput = {
  move: Move;
  before: PositionEval;
  after: PositionEval;
  winBefore: number;
  winAfter: number;
  /** The engine's view of the position before the move with the other side to move: what they threatened. */
  threat?: PositionEval;
};

export function explainMove({ move, before, after, winBefore, winAfter, threat }: ExplainInput): Explanation {
  const me = move.color as Side;
  const them = other(me);
  const sign = me === "w" ? 1 : -1;
  const best = before.best ? play(before.fen, [before.best], 1)[0] : undefined;
  const bestLine = play(before.fen, before.pv);
  const reply = play(after.fen, after.pv);
  const played = [move, ...reply];
  const loss = winBefore - winAfter;
  const better = loss >= 20 ? "was much better" : "was better";
  const isBest = best && best.lan === move.lan;

  // 1. Missing a forced mate.
  if (before.mate !== undefined && Math.sign(before.mate) === sign && best && !isBest && (after.mate === undefined || Math.sign(after.mate) !== sign)) {
    const n = Math.abs(before.mate);
    const backRank = isBackRankMate(bestLine.slice(0, 2 * n - 1));
    const how = n <= 3 && bestLine.length >= 2 * n - 1 ? `: ${formatLine(bestLine.slice(0, 2 * n - 1))}` : `, starting with ${moveName(best)}`;
    const problem = `You had a forced ${backRank ? "back-rank mate" : "mate"} in ${n}${how}.`;
    return { text: problem, problem, theme: backRank ? "back-rank" : "missed-tactic" };
  }

  // What went wrong, and what was better, are worked out separately and joined.
  const parts = problemPart();
  const free = parts.text && !parts.mate ? toTake(parts) : null;
  if (free) return { text: `${free} ${parts.text}`, problem: parts.text, theme: "missed-tactic" };
  const fix = betterPart(parts);
  const text = [parts.text, fix?.text].filter(Boolean).join(" ");
  // With nothing wrong to name, the short note is the better move without its line.
  const short = parts.text || (fix?.text ?? "").replace(/ \((then )?[^()]*\)\.$/, ".");
  return { text, problem: short, theme: parts.theme ?? fix?.theme ?? "prophylaxis" };

  type Key = { square: Square; captured?: PieceSymbol };
  type Part = { text: string; theme?: Theme };
  type Problem = { text: string; theme?: Theme; keys: Key[]; poisoned?: boolean; mate?: boolean; lost?: Payoff | null; threatened?: Move; motifTargets?: Square[] };

  function problemPart(): Problem {
    const first = reply[0];
    // Walking into mate.
    if (after.mate !== undefined && Math.sign(after.mate) === -sign && first) {
      const n = Math.abs(after.mate);
      const mateLine = reply.slice(0, 2 * n - 1);
      const backRank = isBackRankMate(mateLine);
      const how = n <= 3 && mateLine.length === 2 * n - 1 && mateLine.at(-1)!.san.includes("#") ? `: ${formatLine(mateLine)}` : `, starting with ${moveName(first)}`;
      return {
        text: `This allows ${backRank ? "a back-rank mate" : "mate"} in ${n}${how}.`,
        theme: backRank ? "back-rank" : "king-attack",
        keys: mateLine.filter((m) => m.color === them).map((m) => ({ square: m.to, captured: undefined })),
        mate: true,
      };
    }
    const lost = payoff(before.fen, played, me, -1, 1);
    const threatLine = threat && first ? play(threat.fen, threat.pv) : [];
    const threatened = threatLine[0] && threatLine[0].lan === first?.lan ? threatLine[0] : undefined;
    // Squares the opponent's line needs: its first move and what it captures on the way.
    const keys = reply.slice(0, 6).filter((m, i) => m.color === them && (i === 0 || m.captured)).map((m) => ({ square: m.to, captured: m.captured }));
    const poison = first ? poisonedCapture(first.after, reply[1]?.lan) : null;
    const trap = poison ? ` If you take the ${NAME[poison.take.captured!]} (${moveName(poison.take)}), ${formatLine(poison.mate).replace(/#$/, "")} is mate.` : "";
    if (poison) keys.push(...poison.mate.filter((m) => m.color === them).map((m) => ({ square: m.to, captured: undefined })));

    if (lost && lost.balance <= -1 && first) {
      const rest = lost.moves.slice(1);
      const line = formatLine(rest);
      const motif = motifOf(first);
      const middlegame = pieceMaterial(before.fen) > 20;
      const end = lost.moves.at(-1)!.after;
      const kingStays = kingSquare(end, me) === kingSquare(before.fen, me);
      const cover = middlegame && kingStays && loss >= 20 && kingCover(end, me) < kingCover(before.fen, me) ? ", and your king loses its pawn cover" : "";
      const result = `${lossWords(lost, me)}${cover}`;
      // The lesson theme: the tactic if there is one, else a piece left undefended, else not seeing the threat.
      const loose = first.captured && !isDefended(after.fen, first.to);
      const theme: Theme = motif ? motif.kind : loose ? "loose-piece" : threatened ? "prophylaxis" : "bad-trade";
      // They were already threatening it, and the move didn't deal with it.
      if (threatened && !(first.captured && first.to === landed(move))) {
        const what = motif ? `, which ${describeMotif(motif, "your")}` : "";
        return {
          text: `${COLOR[them]} was already threatening ${moveName(first)}${what}. ${moveName(move)} doesn't deal with it: after ${line}, ${result}.${trap}`,
          theme,
          keys,
          lost,
          threatened,
        };
      }
      // Taking something that was defended.
      if (move.captured && first.captured && first.to === landed(move)) {
        const by = `${NAME[first.piece]} on ${first.from}`;
        return { text: `Taking on ${landed(move)} looked free, but the ${by} defends it: after ${line}, ${result}.${trap}`, theme: "bad-trade", keys, lost };
      }
      // Leaving the moved piece where it can be taken.
      if (first.captured && first.to === landed(move)) {
        const king = kingSquare(before.fen, them);
        const offer = move.piece === "p" && king && dist(landed(move), king) <= 3;
        if (offer)
          return {
            text: `${moveName(move)} offers the pawn to open lines at ${COLOR[them]}'s king, but ${moveName(first)} just takes it, and the attack isn't worth the pawn.${trap}`,
            theme: "king-attack",
            keys,
            lost,
          };
        const loose = !isDefended(after.fen, landed(move));
        const where = `your ${NAME[move.piece]} on ${landed(move)}`;
        return {
          text: `${loose ? `This leaves ${where} undefended` : `This puts ${where} where it can be taken`}: after ${line}, ${result}.${trap}`,
          theme: loose ? "loose-piece" : "bad-trade",
          keys,
          lost,
        };
      }
      const after1 = rest.length > 1 ? `after ${formatLine(rest.slice(1))}, ` : "";
      if (poison) return { text: `${moveName(move)} lets ${COLOR[them]} play ${moveName(first)}.${trap} ${cap(after1)}${result}.`, theme: "king-attack", keys, lost, poisoned: true };
      if (motif)
        return { text: `${moveName(first)} ${describeMotif(motif, "your")}: ${after1}${result}.`, theme, keys, lost, motifTargets: motifSquares(motif) };
      return { text: `After ${line}, ${result}.`, theme, keys, lost };
    }
    if (poison) {
      // The trap is set even though the engine's reply only wins a little or nothing.
      const win = lost && lost.balance <= -1 ? `, and ${lossWords(lost, me)}` : "";
      return {
        text: `${moveName(move)} lets ${COLOR[them]} play ${moveName(first!)}.${trap.trimEnd()}${win ? ` Otherwise${win.replace(/^, and/, "")}.` : ""}`,
        theme: "king-attack",
        keys,
        poisoned: true,
        lost,
      };
    }
    return { text: "", keys, lost };
  }

  /** A big piece you could simply take, worth more than what the move lost: that comes first. */
  function toTake(p: Problem): string | null {
    if (!best?.captured || isBest || (move.captured && VALUE[move.captured] >= VALUE[best.captured]) || bestLine[0]?.lan !== best.lan) return null;
    const back = bestLine[1]?.captured && bestLine[1].to === best.to ? bestLine[1] : undefined;
    const now = VALUE[best.captured] - (back ? VALUE[best.piece] : 0);
    const gain = payoff(before.fen, bestLine, me, 1);
    if (now < 3 || now <= -(p.lost?.balance ?? 0) || !gain || gain.balance < now) return null;
    return `${COLOR[them]}'s ${NAME[best.captured]} was there to take: ${moveName(best)} wins it${back ? ` for a ${NAME[best.piece]} (${formatLine([back])})` : ""}.`;
  }

  function betterPart(p: Problem): Part | null {
    if (!best || isBest) return null;
    const gain = payoff(before.fen, bestLine, me, 1);
    const ownResult = p.lost?.balance ?? payoff(before.fen, played, me, 1, 1)?.balance ?? 0;
    const wins = !!gain && gain.balance >= 1 && gain.balance >= ownResult + 1;
    // A big material win comes first. A small one waits until the tactic itself is explained.
    if (wins && (!p.lost || gain!.balance >= 3)) return winReason(best, gain!, p);
    return tacticReason(best, p) ?? (wins ? winReason(best, gain!, p) : quietReason(best, p));
  }

  function winReason(best: Move, gain: Payoff, p: Problem): Part {
    const motif = motifOf(best);
    const how = motif ? `${describeMotif(motif, "the")} and ` : "";
    const line = gain.moves.length > 1 ? ` (${formatLine(gain.moves.slice(1))})` : "";
    const lead = p.text ? `${moveName(best)} ${better}: it ` : `You missed ${moveName(best)}: it `;
    return { text: `${lead}${how}${gainWords(gain, them)}${line}.`, theme: p.theme ? undefined : "missed-tactic" };
  }

  function tacticReason(best: Move, p: Problem): Part | null {
    const name = moveName(best);
    // It stops the mate.
    if (p.mate && (before.mate === undefined || Math.sign(before.mate) === sign)) {
      const covered = covers(best.after, landed(best), p.keys);
      if (covered.length) return { text: `${name} was much better: the ${NAME[best.piece]} covers ${covered.join(" and ")}, and there's no mate.` };
      const how = best.captured ? `it takes the ${NAME[best.captured]}, and there's no mate` : "it avoids the mate";
      return { text: `${name} was much better: ${how}.` };
    }
    // It takes a forked or pinned piece out of the tactic.
    if (p.motifTargets?.includes(best.from))
      return { text: `${name} ${better}: it moves your ${NAME[best.piece]} off ${best.from}, out of the way of ${moveName(reply[0])}.` };
    // It saves a piece the opponent's line goes on to take.
    const taken = reply.slice(0, 6).find((m) => m.color === them && m.captured && m.to === best.from);
    if (p.lost && taken && best.piece !== "p")
      return {
        text: best.captured
          ? `${name} ${better}: it trades on ${landed(best)} first, so your ${NAME[best.piece]} on ${best.from} can't be taken.`
          : `${name} ${better}: it moves your ${NAME[best.piece]} out of danger first.`,
      };
    // It stops the trick: the better move covers the squares the opponent's line needed.
    const covered = covers(best.after, landed(best), p.keys);
    if (p.text && covered.length) {
      const sq = covered.length === 1 ? covered[0] : `${covered.slice(0, -1).join(", ")} and ${covered.at(-1)}`;
      return { text: `${name} ${better}: the ${NAME[best.piece]} covers ${sq}, so ${p.poisoned || covered.length > 1 ? "none of that works" : "that doesn't work"}.` };
    }
    // It dealt with the threat directly.
    if (p.threatened) {
      const t = p.threatened;
      const how = landed(best) === t.from ? `it takes the ${NAME[t.piece]} that was making the threat` : best.from === t.to ? `it moves your ${NAME[best.piece]} out of the way` : "";
      if (how) return { text: `${name} ${better}: ${how}.` };
    }
    return null;
  }

  function quietReason(best: Move, p: Problem): Part {
    const name = moveName(best);
    // With tempo: it attacks a piece, and the reply has to move it.
    const reply1 = bestLine[1];
    if (bestLine[0]?.lan === best.lan && reply1 && !best.captured) {
      const c = new Chess(best.after);
      const target = c.get(reply1.from);
      const forcing = target && (VALUE[target.type] > VALUE[best.piece] || !c.isAttacked(reply1.from, them));
      const moved = !reply1.captured && target && target.type !== "p" && target.type !== "k";
      if (target && moved && forcing && target.color === them && c.attackers(reply1.from, me).includes(landed(best))) {
        const verb = best.piece === "p" ? "kicks" : "chases";
        const follow = bestLine.length > 2 ? ` (${formatLine(bestLine.slice(1, 4))})` : "";
        return { text: `${name} ${better}: it ${verb} the ${NAME[target.type]} off ${reply1.from} first${follow}.` };
      }
    }
    // Positional reasons, compared after each side's reply.
    const bad = reply[0]?.after ?? after.fen;
    const good = (bestLine[0]?.lan === best.lan ? bestLine[1]?.after : undefined) ?? best.after;
    const reasons = compareFor(bad, good, me, { opening: Number(move.before.split(" ")[5]) <= 12 }).filter((r) => r.weight >= 2);
    if (reasons.length) {
      const top = reasons.slice(0, 2);
      return { text: `${name} ${better}: it ${joinReasons(top.map((r) => r.text))}.`, theme: top[0].theme };
    }
    const plain = plainReason(best, p);
    if (plain) return plain;
    // Nothing checks out: say less, and show the line.
    const then = bestLine[0]?.lan === best.lan && bestLine.length > 1 ? ` (then ${formatLine(bestLine.slice(1, 6))})` : "";
    const slip = !p.text && loss < 10 ? (winAfter >= 70 ? "A small slip, and you're still clearly better. " : winAfter <= 30 ? "A small slip in a hard position. " : "A small slip. ") : "";
    return { text: `${slip}Stockfish prefers ${name}${then}.` };
  }

  /** What the piece that just moved would win next if they did nothing. */
  function aims(m: Move): Move | undefined {
    const free = passTurn(m.after);
    const { move: next, gain } = free ? bestCapture(free) : { gain: 0 };
    return next && gain >= 1 && next.from === landed(m) ? next : undefined;
  }

  /** Nothing won or lost, and no plan that stands out: what their reply gets, or what the better move does that yours doesn't. */
  function plainReason(best: Move, p: Problem): Part | null {
    const name = moveName(best);
    const first = reply[0];
    const known = bestLine[0]?.lan === best.lan;
    const opening = Number(move.before.split(" ")[5]) <= 12;
    if (!p.text) {
      // It trades into a king and pawn ending that's worse than what you had.
      const bare = played.slice(0, 4).some((m) => m.captured && pieceMaterial(m.after) === 0);
      if (bare && known && bestLine.length >= 4 && !bestLine.slice(0, 4).some((m) => pieceMaterial(m.after) === 0)) {
        const how = winAfter <= 25 ? "is lost" : winAfter < 45 ? "is worse for you" : winBefore >= 60 ? "is only level" : "";
        if (how) return { text: `This trades the last pieces, and the ending with only kings and pawns ${how}. ${name} ${better}: it keeps the pieces on.`, theme: "endgame-king" };
      }
      // Their king walks in, and couldn't have after the better move.
      if (first?.piece === "k" && !first.captured && !move.san.includes("+") && !best.san.includes("+") && pieceMaterial(before.fen) <= 20) {
        const up = (Number(first.to[1]) - Number(first.from[1])) * sign < 0;
        if (up && !new Chess(best.after).moves({ verbose: true }).some((m) => m.lan === first.lan))
          return { text: `This lets ${COLOR[them]}'s king come forward with ${moveName(first)}. ${name} ${better}: it stops that.`, theme: "endgame-king" };
      }
    }
    // Their reply attacks the piece you've just moved.
    const at = landed(move);
    const hit =
      !p.text && first && !first.captured && move.piece !== "p" && move.piece !== "k" && VALUE[first.piece] < VALUE[move.piece] && attackedBy(new Chess(first.after), at, them).some((x) => x.square === landed(first));
    const lead = hit ? `${moveName(first)} then attacks your ${NAME[move.piece]}. ` : "";
    // The same thing taken, with another piece.
    if (best.captured && move.captured && best.to === move.to && best.piece !== move.piece)
      return { text: `${lead}Taking on ${best.to} with the ${NAME[best.piece]}, ${name}, ${better}.`, theme: "bad-trade" };
    const back = best.captured && known && bestLine[1]?.captured && bestLine[1].to === best.to;
    if (back && best.piece !== "p" && VALUE[best.captured!] === VALUE[best.piece])
      return { text: `${lead}${name} ${better}: it trades ${best.captured === best.piece ? `${NAME[best.piece]}s` : `your ${NAME[best.piece]} for the ${NAME[best.captured!]}`}.`, theme: "bad-trade" };
    const shared = moveFacts(move);
    const facts = moveFacts(best)
      .map((f) => f.replace(/^wins the/, "takes the"))
      .filter((f) => !shared.includes(f) && !/^attacks the pawn/.test(f) && !/^holds/.test(f) && (opening || !/^(brings|takes space|opens the way)/.test(f)));
    const say = (what: string) => ({ text: `${lead}${name} ${better}: it ${what}.`, theme: hit ? ("activity" as const) : undefined });
    // "Brings a knight out" says little next to a lost piece.
    const small = !facts.length || /^(brings|takes space|opens the way)/.test(facts[0]);
    if (!small) return say(list(facts.slice(0, 2)));
    // Yours loses something, and the better line doesn't.
    if (p.lost && known && bestLine.length > 2 && !payoff(before.fen, bestLine, me, -1)) return { text: `${name} ${better}: nothing is lost there (${formatLine(bestLine.slice(0, 4))}).` };
    const next = aims(best);
    if (next && next.to !== aims(move)?.to) {
      const fork = motifOf(next);
      const does = fork?.kind === "fork" ? `, attacking ${list(fork.targets.map((t) => `the ${NAME[t.piece]}`))} at once` : `, winning the ${NAME[next.captured!]}`;
      return say(`threatens ${Number(before.fen.split(" ")[5]) + 1}${me === "w" ? "." : "…"}${next.san}${does}`);
    }
    if (facts.length) return say(list(facts.slice(0, 2)));
    // The same comparison a few moves on, where the pawns show what the trades did.
    const passed = [...features(before.fen, me).passed, ...features(before.fen, them).passed];
    const already = (text: string) => passed.some((sq) => text.endsWith(`passed pawn on ${sq}`));
    for (const k of [3, 5]) {
      if (!known || !reply[k - 1] || !bestLine[k] || reply[k]?.captured || bestLine[k + 1]?.captured) continue;
      const [why] = compareFor(reply[k - 1].after, bestLine[k].after, me, { opening }).filter((r) => r.weight >= 1.5 && r.theme !== "king-safety" && !r.text.startsWith("keeps") && !already(r.text));
      if (!why) continue;
      // Shown in the line where it happens: yours for what goes wrong, the better one for what goes right.
      const line = /^(avoids|doesn't|stops)/.test(why.text) ? played.slice(0, k + 1) : bestLine.slice(0, k + 1);
      return { text: `${name} ${better}: it ${why.text} (${formatLine(line)}).`, theme: why.theme };
    }
    return hit ? { text: `${lead}${name} ${better}.`, theme: "activity" } : null;
  }
}
