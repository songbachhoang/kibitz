// Why a puzzle's answer works, read off the board and the solution itself: which piece keeps the king
// from getting out, what the fork hits, whose guard was taken away. Nothing is said that the moves
// don't show; when there's nothing to point at, the caller has the theme's general tip.
import { Chess, type Color, type Move, type PieceSymbol, type Square } from "chess.js";
import { playLine } from "./analysis";
import { formatLine, payoff, pieces } from "./explain";
import { landed } from "./chess960";
import { list } from "./move-facts";
import type { Puzzle } from "./practice";
import { motifOf, NAME, VALUE } from "./tactics";

const other = (c: Color): Color => (c === "w" ? "b" : "w");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const near = (a: string, b: string) => Math.max(Math.abs(a.charCodeAt(0) - b.charCodeAt(0)), Math.abs(Number(a[1]) - Number(b[1]))) === 1;
const at = (c: Chess, sq: string) => c.get(sq as Square);
const attackers = (c: Chess, sq: string, by: Color): string[] => c.attackers(sq as Square, by);

type Say = (m: Move) => string;
/** As the start of a sentence: "taking on g7 with the queen", "moving the rook to e8". */
const inWords: Say = (m) => {
  if (/^O-O/.test(m.san)) return "castling";
  const how = m.captured ? `taking on ${landed(m)} with the ${NAME[m.piece]}` : `moving the ${NAME[m.piece]} to ${landed(m)}`;
  return m.promotion ? `${how} and making a ${NAME[m.promotion]}` : how;
};
const inNotation: Say = (m) => formatLine([m]).replace(/[+#]/g, "");

/** "The king can't take the queen, because the bishop on h6 protects it. The knight on e5 covers f7." */
export function whyMate(m: Move): string {
  const c = new Chess(m.after);
  const them = c.turn();
  const me = other(them);
  const king = c.board().flat().find((p) => p && p.type === "k" && p.color === them)!.square;
  const checks = attackers(c, king, me);
  const checker = checks.includes(m.to) ? m.to : checks[0];
  const name = NAME[at(c, checker)!.type];
  const around = [-1, 0, 1].flatMap((f) => [-1, 0, 1].map((r) => `${String.fromCharCode(king.charCodeAt(0) + f)}${Number(king[1]) + r}`)).filter((sq) => sq !== king && /^[a-h][1-8]$/.test(sq));
  const own = around.filter((sq) => at(c, sq)?.color === them);
  if (own.length === around.length) return "Their king is shut in by its own pieces.";

  const out: string[] = [];
  const close = near(king, checker);
  if (checks.length > 1) out.push(`It's check from two pieces at once, so taking or blocking one doesn't help.`);
  const guard = close && attackers(c, checker, me)[0];
  if (guard) out.push(`The king can't take the ${name}, because the ${NAME[at(c, guard)!.type]} on ${guard} protects it.`);

  // Without the king on the board, a line that gives check also covers the square behind him.
  c.remove(king as Square);
  const helpers = new Map<string, string[]>();
  for (const sq of around) {
    if (own.includes(sq) || sq === checker) continue;
    const by = attackers(c, sq, me);
    if (by.some((b) => checks.includes(b))) continue;
    if (by[0]) helpers.set(by[0], [...(helpers.get(by[0]) ?? []), sq]);
  }
  const covers = [...helpers].sort((a, b) => b[1].length - a[1].length).slice(0, 2);
  if (covers.length) out.push(`${cap(covers.map(([sq, on]) => `the ${NAME[at(c, sq)!.type]} on ${sq} covers ${list(on)}`).join(", and "))}.`);
  if (own.length >= 2) out.push(`Its own ${own.every((sq) => at(c, sq)!.type === "p") ? "pawns" : "pieces"} block ${covers.length || guard ? "the other ways out" : "its way out"}.`);
  if (own.length === 1) out.push(`Its own ${NAME[at(c, own[0])!.type]} is in the way on ${own[0]}.`);
  if (!out.length || (!covers.length && !own.length && !guard)) out.push(`The ${name} covers every square the king could go to.`);
  return out.join(" ").replace("Its own", covers.length || guard || checks.length > 1 ? "Its own" : "Their king's own").replace("The king can't", "Their king can't");
}

function mate(line: Move[], say: Say): string {
  const last = line.at(-1)!;
  const why = whyMate(last);
  if (line.length === 1) return `${cap(say(last))} is checkmate. ${why}`;
  const [first, reply] = line;
  const given = reply.to === first.to && !!reply.captured && VALUE[first.piece] >= 3;
  const only = new Chess(first.after).moves().length === 1;
  const short = line.length === 3;
  const end = short ? `${say(last)} is checkmate` : `it ends with checkmate: ${say(last)}`;
  if (given) return `${cap(say(first))} gives up the ${NAME[first.promotion ?? first.piece]}${only ? ", and they have to take it. Then" : ". If they take it,"} ${end}. ${why}`;
  if (only) return `${cap(say(first))} leaves them only one legal move. Then ${end}. ${why}`;
  if (line.every((m, i) => i % 2 || /[+#]/.test(m.san))) return `Every move is a check, so they never get time for anything else. ${cap(short ? end : `${say(last)} is checkmate`)}. ${why}`;
  return `${cap(say(last))} is checkmate. ${why}`;
}

/** What makes the move at `i` work, when a later move of the solution cashes it in. */
function idea(line: Move[], i: number, say: Say): { text: string; took?: Move } | undefined {
  const m = line[i];
  const me = m.color;
  const them = other(me);
  const before = new Chess(m.before);
  const after = new Chess(m.after);
  const reply = line[i + 1];
  const later = line.slice(i + 2, i + 5).filter((x, k) => k % 2 === 0 && x.captured);
  const the = (p: PieceSymbol) => `the ${NAME[p]}`;

  // Taking back is only that.
  const back = i > 0 && !!line[i - 1].captured && line[i - 1].to === m.to;
  if (m.captured && !back && !m.flags.includes("e") && VALUE[m.captured] >= 3 && !before.isAttacked(m.to, them))
    return {
      text: i
        ? `First comes ${say(line[0])}${/\+/.test(line[0].san) ? ", with check" : ""}. Then nothing protects the ${NAME[m.captured]} on ${m.to}, and you take it.`
        : `Nothing protected the ${NAME[m.captured]} on ${m.to}, so you can simply take it.`,
      took: m,
    };

  const motif = motifOf(m);
  if (motif?.kind === "fork") {
    const took = later.find((x) => x.from === m.to && motif.targets.some((t) => t.square === x.to || t.piece === x.captured));
    const targets = [...motif.targets].sort((a, b) => (b.piece === "k" ? 100 : VALUE[b.piece]) - (a.piece === "k" ? 100 : VALUE[a.piece]));
    if (took) return { text: `${cap(say(m))} attacks ${list(targets.map((t) => the(t.piece)))} at once. They can only save one, and you take ${the(took.captured!)}.`, took };
  }
  if (motif?.kind === "skewer") {
    const took = later.find((x) => x.from === m.to && x.captured === motif.behind.piece);
    if (took) return { text: `${cap(say(m))} attacks ${the(motif.front.piece)}, with ${the(motif.behind.piece)} right behind it. When the first one moves, you take the second.`, took };
  }
  if (motif?.kind === "pin") {
    const took = later.find((x) => x.to === motif.pinned.square);
    if (took) return { text: `${cap(say(m))} pins ${the(motif.pinned.piece)} on ${motif.pinned.square}: ${the(motif.behind.piece)} is right behind it. It can't get away, and you take it.`, took };
  }
  for (const x of later) {
    const prey = `${the(x.captured!)} on ${x.to}`;
    const slides = ["b", "r", "q"].includes(x.piece);
    // Still standing where it stood when the idea began.
    if (VALUE[x.captured!] < 3 || at(before, x.to)?.type !== x.captured || at(before, x.to)?.color !== them) continue;
    if (slides && x.from !== m.to && at(before, x.from)?.type === x.piece && !attackers(before, x.to, me).includes(x.from) && attackers(after, x.to, me).includes(x.from))
      return { text: `${cap(say(m))} opens the line of your ${NAME[x.piece]} on ${x.from} to ${prey}${/\+/.test(m.san) ? ", with check, so they have no time to save it" : ""}.`, took: x };
    if (m.captured && x.to !== m.to && attackers(before, x.to, them).includes(m.to)) return { text: `${cap(say(m))} takes the ${NAME[m.captured]} that protected ${prey}.`, took: x };
    if (reply && x.to !== reply.to && attackers(after, x.to, them).includes(reply.from) && !attackers(new Chess(reply.after), x.to, them).includes(reply.to))
      return { text: `${cap(say(m))} pulls their ${NAME[reply.piece]} away from protecting ${prey}.`, took: x };
  }
  return undefined;
}

/** Why the answer works, or undefined when the board doesn't show a reason worth telling. */
export function puzzleNote(p: Pick<Puzzle, "fen" | "line">, beginner = false): string | undefined {
  const line = playLine(p.fen, p.line, 20);
  if (!line.length) return undefined;
  const say = beginner ? inWords : inNotation;
  const last = line.at(-1)!;
  if (last.san.endsWith("#")) return mate(line, say);

  const me = line[0].color;
  // A pawn that became a queen, and stayed one.
  const promoted = line.findIndex((m, i) => m.color === me && m.promotion && !line.slice(i + 1).some((r) => r.color !== me && r.to === m.to));
  // Puzzles often stop at the capture that wins: then the count so far isn't the whole story.
  const sum = payoff(p.fen, line, me, 1);
  const gain = sum && last.captured && VALUE[last.captured] >= 3 && !sum.moves.includes(last) ? null : sum;
  for (let i = 0; i < line.length; i += 2) {
    const found = idea(line, i, say);
    if (!found) continue;
    const simple = gain && !gain.lost.length && gain.won.length === 1 && gain.won[0] === found.took?.captured;
    const result = !gain || simple || !gain.won.length ? "" : ` In the end you win ${pieces(gain.won, gain.lost.length ? "their" : "")}${gain.lost.length ? ` for ${pieces(gain.lost)}` : ""}.`;
    return found.text + result;
  }
  if (promoted >= 0) return `Your pawn gets to the last row and becomes a ${NAME[line[promoted].promotion!]}.${line[promoted].promotion === "q" ? " They can't stop it in time." : ""}`;
  const motif = motifOf(last);
  if (motif?.kind === "fork") return `${cap(say(last))} attacks ${list(motif.targets.map((t) => `the ${NAME[t.piece]}`))} at once, and they can only save one.`;
  if (gain?.won.length) return `When the captures are over, you've won ${pieces(gain.won, gain.lost.length ? "their" : "")}${gain.lost.length ? ` for ${pieces(gain.lost)}` : ""}.`;
  return last.captured && VALUE[last.captured] >= 3 ? `${cap(say(last))} wins the ${NAME[last.captured]}.` : undefined;
}
