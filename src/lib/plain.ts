// Notes for players just starting: the same facts as explain.ts, read off the same engine lines, but in
// words and without a line of moves to follow. "Your knight wasn't safe on d6: their bishop can take
// it." Each note has a topic, which picks the habit to carry into the next game and where to practise it.
import { Chess, type Move, type PieceSymbol, type Square } from "chess.js";
import { forSide, playLine } from "./analysis";
import { landed } from "./chess960";
import type { EasySet } from "./easy-sets";
import { newQueen, payoff, pieces, type ExplainInput, type Payoff } from "./explain";
import { beginnerHabit } from "./levels";
import { moveFacts } from "./move-facts";
import type { Theme } from "./positional";
import { isDefended, motifOf, NAME, VALUE } from "./tactics";
import type { MoveClass, Review, Side } from "./types";

export type Topic =
  | "missed-mate"
  | "allowed-mate"
  /** A piece moved to where it can be taken. */
  | "unsafe-square"
  /** A piece was already attacked, and the move left it there. */
  | "left-hanging"
  /** The move let them take something else. */
  | "exposed"
  /** Took something protected, with a piece worth more. */
  | "bad-capture"
  | "double-attack"
  | "missed-win"
  /** Lost over several moves. */
  | "later"
  /** Nothing a beginner could point at. */
  | "quiet";

export type Plain = {
  /** What the move ran into; empty when nothing is lost to see. Never names the better move. */
  problem: string;
  /** What there was to win instead, when that's the point. */
  missed: string;
  topic: Topic;
  /** 2: there to see on the board; 1: a few moves away; 0: only a strong player would know. */
  clear: 0 | 1 | 2;
};

/** The note as shown once the better move is out. */
export const plainText = (p: Plain) => [p.problem, p.missed].filter(Boolean).join(" ");

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const list = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

/** Who's who in the sentences: told to the player who moved, or about their opponent's move. */
function voice(me: Side, you: boolean) {
  const mine = you ? "your" : "their";
  const theirs = you ? "their" : "your";
  /** "their bishop takes your knight on d6, check" */
  const act = (m: Move) => {
    const [owner, foe] = m.color === me ? [mine, theirs] : [theirs, mine];
    const check = m.san.endsWith("+") ? ", check" : "";
    if (/^O-O/.test(m.san)) return `${owner} king castles${check}`;
    const to = landed(m);
    const what = m.captured ? `takes ${foe} ${NAME[m.captured]} on ${m.flags.includes("e") ? `${to[0]}${m.from[1]}` : to}` : `goes to ${to}`;
    return `${owner} ${NAME[m.piece]} ${what}${m.promotion ? ` and becomes a ${NAME[m.promotion]}` : ""}${check}`;
  };
  return { i: you ? "you" : "they", they: you ? "they" : "you", mine, theirs, act };
}
type Voice = ReturnType<typeof voice>;

/** What the captures on one square come to, for the side that starts them with the line's first move. */
function exchange(line: Move[]) {
  const [first] = line;
  if (!first?.captured) return 0;
  let net = VALUE[first.captured];
  for (let i = 1; i < line.length && line[i].captured && line[i].to === first.to; i++) net += (i % 2 ? -1 : 1) * VALUE[line[i].captured!];
  return net;
}

/** "you've lost your rook", "you've given up your rook and only got a pawn back". */
function lossWords(p: Payoff, me: Side, v: Voice) {
  const queen = newQueen(p, me);
  if (queen) return `${v.theirs} pawn has become a ${NAME[queen]}`;
  if (!p.lost.length) return `${v.i}'ve come out with less than before`;
  return p.won.length ? `${v.i}'ve given up ${pieces(p.lost, v.mine)} and only got ${pieces(p.won)} back` : `${v.i}'ve lost ${pieces(p.lost, v.mine)}`;
}

/** What a move attacks next, when it's worth more than the piece or nothing protects it: "their rook". */
function preysOn(m: Move, owner: string): string | null {
  const c = new Chess(m.after);
  const from = landed(m);
  const mine = m.promotion ?? m.piece;
  const prey = c
    .board()
    .flat()
    .filter((s) => s && s.color !== m.color && s.type !== "k" && VALUE[s.type] >= 3 && c.attackers(s.square, m.color).includes(from))
    .filter((s) => VALUE[s!.type] > VALUE[mine] || !c.isAttacked(s!.square, s!.color))
    .sort((a, b) => VALUE[b!.type] - VALUE[a!.type])[0];
  return prey ? `${owner} ${NAME[prey.type]}` : null;
}

/** "and attacks your king and your queen at the same time": what a move hits, when it hits it for real. */
function hits(m: Move, owner: string): { text: string; fork: boolean } | null {
  const motif = motifOf(m);
  if (!motif) return null;
  const name = (p: PieceSymbol) => `${owner} ${NAME[p]}`;
  if (motif.kind === "fork") {
    const order = [...motif.targets].sort((a, b) => (b.piece === "k" ? 100 : VALUE[b.piece]) - (a.piece === "k" ? 100 : VALUE[a.piece]));
    return { text: `and attacks ${list(order.map((t) => name(t.piece)))} at the same time`, fork: true };
  }
  if (motif.kind === "skewer") return { text: `and attacks ${name(motif.front.piece)}, with ${name(motif.behind.piece)} right behind it`, fork: false };
  if (motif.behind.piece === "k") return { text: `and ${name(motif.pinned.piece)} can't move, because ${name("k")} is right behind it`, fork: false };
  return { text: `and ${name(motif.pinned.piece)} is stuck: if it moves, ${name(motif.behind.piece)} behind it is open`, fork: false };
}

type Part = Pick<Plain, "topic" | "clear"> & { text: string };

/** What a flagged move did, in words. `you` is false for the opponent's moves. */
export function plainNote({ move, before, after, winBefore, winAfter }: ExplainInput, you = true): Plain {
  const me = move.color as Side;
  const them: Side = me === "w" ? "b" : "w";
  const sign = me === "w" ? 1 : -1;
  const v = voice(me, you);
  const bestLine = playLine(before.fen, before.pv.length ? before.pv : before.best ? [before.best] : [], 12);
  const best = bestLine[0];
  const reply = playLine(after.fen, after.pv, 12);
  const played = [move, ...reply];
  const lost = payoff(before.fen, played, me, -1, 1);

  const p = problem();
  const m = best && best.lan !== move.lan ? missed(best) : null;
  // One thing to learn: what went wrong, and what was missed only when that's as big.
  const both = p && m && (m.topic === "missed-mate" || (m.clear === 2 && m.worth >= Math.max(3, -(lost?.balance ?? 0))));
  if (p) return { problem: p.text, missed: both ? m.text : "", topic: p.topic, clear: p.clear };
  if (m) return { problem: "", missed: m.text, topic: m.topic, clear: m.clear };
  return { problem: quiet(), missed: does(), topic: "quiet", clear: 0 };

  /** What the better move does that this one doesn't, when the board shows it. */
  function does() {
    if (!you || !best || best.lan === move.lan) return "";
    const same = moveFacts(move);
    const early = Number(move.before.split(" ")[5]) <= 12;
    const [fact] = moveFacts(best).filter((f) => !same.includes(f) && !/^(holds|attacks the pawn|opens the way)/.test(f) && (early || !/^(brings|takes space)/.test(f)));
    return fact ? `The better move ${fact}.` : "";
  }

  function problem(): Part | null {
    const first = reply[0];
    if (!first) return null;
    if (after.mate !== undefined && Math.sign(after.mate) === -sign) {
      const n = Math.abs(after.mate);
      if (n === 1) return { text: `This lets ${v.they === "you" ? "you" : "them"} checkmate on the next move: ${v.act(first)}.`, topic: "allowed-mate", clear: 2 };
      const force = `This lets ${v.they === "you" ? "you" : "them"} force checkmate${n === 2 ? " in two moves" : ""}.`;
      return { text: `${force} It starts when ${v.act(first)}.`, topic: "allowed-mate", clear: n === 2 ? 2 : 1 };
    }
    if (!lost) return null;
    const down = -lost.balance;
    const end = lossWords(lost, me, v);
    const now = exchange(reply);
    const sq = first.to;

    // A double attack, when that's where the loss comes from rather than the first capture.
    const hit = hits(first, v.mine);
    if (hit && down > now) return { text: `${cap(v.act(first))}, ${hit.text}. In the end ${end}.`, topic: "double-attack", clear: hit.fork ? 2 : 1 };

    if (first.captured && now >= 1) {
      const victim = first.captured;
      const more = down > VALUE[victim] ? ` When the captures are over, ${end}.` : "";
      const safe = isDefended(after.fen, sq);
      // Protected by a piece worth no more than the taker, and still the best line doesn't take back.
      const noUse = safe && !more && VALUE[victim] <= VALUE[first.piece] && reply[1] && reply[1].to !== sq ? " Taking back doesn't help here." : "";
      if (sq === landed(move)) {
        if (move.captured && now > VALUE[move.captured]) {
          const worth = VALUE[move.piece] > VALUE[move.captured] ? ` A ${NAME[move.piece]} is worth more than a ${NAME[move.captured]}.` : ` In the end ${end}.`;
          return { text: `The ${NAME[move.captured]} on ${sq} was protected: ${v.act(first)}.${worth}`, topic: "bad-capture", clear: 2 };
        }
        if (!move.captured) {
          const why = !safe
            ? " Nothing protects it."
            : VALUE[victim] > VALUE[first.piece]
              ? ` ${cap(v.i)} can take back, but a ${NAME[victim]} is worth more than a ${NAME[first.piece]}.`
              : noUse;
          return { text: `${cap(v.mine)} ${NAME[victim]} wasn't safe on ${sq}: ${v.theirs} ${NAME[first.piece]} can take it.${why}${why && VALUE[victim] >= down ? "" : more}`, topic: "unsafe-square", clear: 2 };
        }
      } else {
        const c = new Chess(before.fen);
        const there = c.get(sq);
        const attackers = c.attackers(sq, them);
        const hung = there?.type === victim && there.color === me && attackers.length > 0 && (!c.isAttacked(sq, me) || attackers.some((a) => VALUE[c.get(a)!.type] < VALUE[victim] && c.get(a)!.type !== "k"));
        if (hung)
          return { text: `${cap(v.mine)} ${NAME[victim]} on ${sq} was already under attack, and this move doesn't save it: ${v.theirs} ${NAME[first.piece]} takes it.${more || noUse}`, topic: "left-hanging", clear: 2 };
        const guard = there?.type === victim && c.attackers(sq, me).includes(move.from as Square) && !new Chess(after.fen).attackers(sq, me).includes(landed(move));
        const lead = guard ? `${cap(v.mine)} ${NAME[move.piece]} was protecting ${v.mine} ${NAME[victim]} on ${sq}, and now it isn't: ${v.theirs} ${NAME[first.piece]} takes it.` : `Now ${v.act(first)}.`;
        return { text: `${lead}${guard || safe ? "" : " Nothing protects it."}${more || noUse}`, topic: "exposed", clear: 2 };
      }
    }

    // It takes a few moves. Name what the first one attacks when that piece is what goes.
    const prey = lost.moves.slice(3).find((x) => x.color === them && x.captured && new Chess(first.after).attackers(x.to, them).includes(landed(first)) && new Chess(first.after).get(x.to)?.color === me);
    const attack = prey ? ` and attacks ${v.mine} ${NAME[new Chess(first.after).get(prey.to)!.type]}` : "";
    return { text: `Next, ${v.act(first)}${attack}. A few moves later, ${end}.`, topic: "later", clear: down >= 3 && prey ? 1 : 0 };
  }

  function missed(best: Move): (Part & { worth: number }) | null {
    if (before.mate !== undefined && Math.sign(before.mate) === sign && (after.mate === undefined || Math.sign(after.mate) !== sign)) {
      const n = Math.abs(before.mate);
      const first = v.act(best);
      if (n === 1) return { text: `${cap(v.i)} had checkmate on the board: ${first}.`, topic: "missed-mate", clear: 2, worth: 100 };
      return { text: `${cap(v.i)} could force checkmate${n === 2 ? " in two moves" : ""}. It starts when ${first}.`, topic: "missed-mate", clear: n === 2 ? 2 : 1, worth: 100 };
    }
    const own = lost?.balance ?? payoff(before.fen, played, me, 1)?.balance ?? 0;
    // Something they could simply take.
    if (best.captured && !new Chess(best.after).isAttacked(best.to, them) && VALUE[best.captured] > (move.captured ? VALUE[move.captured] : 0)) {
      const next = hits(best, v.theirs);
      const prey = !next?.fork && preysOn(best, v.theirs);
      return {
        text: `${cap(v.i)} could have taken the ${NAME[best.captured]} on ${best.to} for free with ${v.mine} ${NAME[best.piece]}${next?.fork ? `. That also attacks ${next.text.replace(/^and attacks /, "")}` : prey ? `, and it would attack ${prey} next` : ""}.`,
        topic: "missed-win",
        clear: 2,
        worth: VALUE[best.captured],
      };
    }
    const gain = payoff(before.fen, bestLine, me, 1);
    if (!gain || gain.balance < own + 1 || !gain.won.length) return null;
    const now = exchange(bestLine);
    if (best.captured && now >= 1 && VALUE[best.captured] > VALUE[best.piece])
      return {
        text: `${cap(v.i)} could have taken the ${NAME[best.captured]} on ${best.to} with ${v.mine} ${NAME[best.piece]}. Even if ${v.they} take back, a ${NAME[best.captured]} is worth more than a ${NAME[best.piece]}.`,
        topic: "missed-win",
        clear: 2,
        worth: gain.balance,
      };
    const hit = hits(best, v.theirs);
    const wins = `${pieces(gain.won, gain.lost.length ? v.theirs : "the")}${gain.lost.length ? ` for ${pieces(gain.lost)}` : ""}`;
    return { text: `${cap(v.i)} had something stronger: ${v.act(best)}${hit ? `, ${hit.text}` : ""}. In the end that wins ${wins}.`, topic: "missed-win", clear: hit?.fork ? 2 : 1, worth: gain.balance };
  }

  function quiet() {
    if (winAfter >= 62) return `${cap(v.i)}'re still better after this, but there was a stronger move.`;
    if (winAfter > 38) return winBefore >= 62 ? `Nothing is lost right away, but ${v.mine} lead is gone.` : "Nothing is lost right away, but there was a stronger move.";
    const how = winAfter <= 15 ? "losing" : "worse";
    return reply[0] ? `Nothing is lost right away, but after ${v.act(reply[0])}, ${v.i}'re ${how}.` : `After this ${v.i}'re ${how}.`;
  }
}

/** Why a strong move was strong, without percentages. */
export function plainPraise({ move, before, after }: Pick<ExplainInput, "move" | "before" | "after">, cls: MoveClass, you = true): string {
  const me = move.color as Side;
  const v = voice(me, you);
  const lead = cls === "brilliant" ? `${cap(v.i)} offered material here, and it's the best move on the board.` : `${cap(v.i)} found the move that matters here. The others were clearly worse.`;
  const sign = me === "w" ? 1 : -1;
  if (after.mate !== undefined && Math.sign(after.mate) === sign) return `${lead} It leads to checkmate.`;
  const hit = hits(move, v.theirs);
  if (hit?.fork) return `${lead} ${cap(v.act(move))}, ${hit.text}.`;
  const gain = payoff(before.fen, [move, ...playLine(after.fen, after.pv, 12)], me, 1);
  if (gain?.won.length && gain.balance >= 1) return `${lead} It wins ${pieces(gain.won, gain.lost.length ? v.theirs : "the")}${gain.lost.length ? ` for ${pieces(gain.lost)}` : ""}.`;
  return lead;
}

/** The plain note for a move of a saved review, or undefined for a move without one. */
export function plainFor(review: Pick<Review, "moves" | "evals">, ply: number, you = true): Plain | undefined {
  const mr = review.moves[ply - 1];
  const before = review.evals[ply - 1];
  const after = review.evals[ply];
  if (!mr || !before || !after) return undefined;
  const move = playLine(before.fen, [mr.uci], 1)[0];
  if (!move) return undefined;
  if (mr.cls === "great" || mr.cls === "brilliant") return { problem: plainPraise({ move, before, after }, mr.cls, you), missed: "", topic: "quiet", clear: 2 };
  if (mr.cls !== "inaccuracy" && mr.cls !== "mistake" && mr.cls !== "blunder") return undefined;
  return plainNote({ move, before, after, winBefore: forSide(before, mr.color), winAfter: forSide(after, mr.color) }, you);
}

export type Habit = { heading: string; habit: string; concept: string; puzzles: EasySet };

const HABIT: Record<Exclude<Topic, "quiet">, Habit> = {
  "missed-mate": {
    heading: "Look at your checks first",
    habit: "When their king has few squares to go to, go through every check you can give before you play anything else. One of them may be mate.",
    concept: "checks-captures-threats",
    puzzles: "mate-in-1",
  },
  "allowed-mate": {
    heading: "Look at their checks",
    habit: "Before you move, find every check they could give next. If your king would have nowhere to go, deal with that first.",
    concept: "checks-captures-threats",
    puzzles: "mate-in-1",
  },
  "unsafe-square": {
    heading: "Is the new square safe?",
    habit: "Before you let go of a piece, look at the square it lands on. Can a pawn or a piece take it there?",
    concept: "blunder-check",
    puzzles: "free-piece",
  },
  "left-hanging": {
    heading: "What did their move attack?",
    habit: "After every move they make, ask what it attacks. If one of your pieces can be taken, deal with that before your own plan.",
    concept: "blunder-check",
    puzzles: "free-piece",
  },
  exposed: {
    heading: "What does your move leave behind?",
    habit: "Before you move a piece, ask what it was protecting, and what they can take once it's gone.",
    concept: "loose-pieces",
    puzzles: "free-piece",
  },
  "bad-capture": {
    heading: "Count before you capture",
    habit: "Before you take something, check who can take back. A knight for a pawn is a bad trade, even if you took first.",
    concept: "counting",
    puzzles: "free-piece",
  },
  "double-attack": {
    heading: "Watch for two attacks at once",
    habit: "Look at where their knights and queen can go next. If one square hits two of your pieces, move one of them or guard that square.",
    concept: "forks",
    puzzles: "free-piece",
  },
  "missed-win": {
    heading: "What can you take?",
    habit: "On every move, look at each of their pieces and ask whether you can take it, and whether anything takes back. Do that before you think about plans.",
    concept: "checks-captures-threats",
    puzzles: "free-piece",
  },
  later: {
    heading: "Ask what they'll do next",
    habit: "Before you move, picture their best answer. If it attacks one of your pieces, make sure that piece has somewhere to go.",
    concept: "blunder-check",
    puzzles: "free-piece",
  },
};

/** The habit behind a moment. A quiet slip falls back to what its theme says about development, kings and pawns. */
export function habitFor(topic: Topic, theme?: Theme | "clean"): Habit {
  return topic === "quiet" ? { ...beginnerHabit(theme ?? "clean"), puzzles: "free-piece" } : HABIT[topic];
}

const HINT: Record<Exclude<Topic, "quiet">, string> = {
  "missed-mate": "There's a checkmate to find. Go through every check.",
  "allowed-mate": "Your king is in danger. Look at the checks they have next.",
  "unsafe-square": "The square you chose wasn't safe. Look at what can take there.",
  "left-hanging": "Something of yours is under attack. What is it?",
  exposed: "Your move let them take something. Look for a move that keeps everything safe.",
  "bad-capture": "That capture wasn't safe. Count who can take back.",
  "double-attack": "Watch for a move of theirs that attacks two things at once.",
  "missed-win": "There's something here for you. Look at what you can take, and at your checks.",
  later: "What would they do next? Look at which of your pieces they can attack.",
};

/** Where to look before trying, for a player just starting. Undefined for a quiet slip: use the usual hint. */
export function plainHint(topic: Topic, answer?: string): string | undefined {
  if (topic === "quiet") return undefined;
  if (topic === "missed-win" && answer && !/[x+]/.test(answer)) return "There's a strong move here. Look for one that makes a threat.";
  return HINT[topic];
}
