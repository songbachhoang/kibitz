// A review as a few moments to replay: which ones, what to say before you try, and what a wrong try
// runs into. The answer is never named before it's found: notes that would give it away are held back.
import { forSide, playLine } from "./analysis";
import { explainMove } from "./explain";
import { sanWords } from "./levels";
import { mistakeMoments, type Lesson, type TurningPoint } from "./lesson";
import { pliesBefore } from "./pgn";
import { habitFor, plainFor, plainHint, plainNote, type Habit, type Plain } from "./plain";
import type { Theme } from "./positional";
import { standing } from "./scenarios";
import { plyLabel } from "./traps";
import type { PositionEval, Review, Side } from "./types";

export type Moment = TurningPoint & {
  /** The mistake went unpunished: what they played instead, and what they missed. */
  escaped?: { played: string; missed: string };
  /** For a player just starting: the note in words, and what it's about. */
  plain?: Plain;
};

/** Whether a note names the move ("3.e4", "12…Nf6"). */
export const namesMove = (note: string | undefined, san: string) => !!note && new RegExp(`[.…\\s]${san.replace(/[+=#]/g, "\\$&")}(?![\\w])`).test(` ${note}`);

function escape(review: Pick<Review, "moves" | "evals">, ply: number): Moment["escaped"] {
  const reply = review.moves[ply]; // the opponent's move right after
  if (!reply?.bestSan || reply.bestSan === reply.san || (reply.cls !== "mistake" && reply.cls !== "blunder")) return undefined;
  const at = pliesBefore(review.evals[ply].fen) + 1;
  return { played: plyLabel(at, reply.san), missed: plyLabel(at, reply.bestSan) };
}

/** How much a moment counts for a player just starting, by how plain it is on the board. */
const CLEAR = [0.4, 0.7, 1] as const;
const teaches = (m: Moment) => (m.winBefore - m.winAfter) * CLEAR[m.plain?.clear ?? 0];

/**
 * A beginner's mistakes: the two that cost the most, counting less the ones only a strong player
 * would see. A piece left hanging teaches more than a bigger slip nobody at the board could name.
 */
function beginnerMistakes(review: Pick<Review, "moves" | "evals">, side: Side): Moment[] {
  const all: Moment[] = mistakeMoments(review, side, 10).map((t) => ({ ...t, plain: plainFor(review, t.ply) }));
  const top = [...all].sort((a, b) => teaches(b) - teaches(a)).slice(0, 2);
  return all.filter((m) => top.includes(m));
}

/**
 * The two to four moments a review opens on: the mistakes that changed the game in the order they
 * came (fewer for players just starting), then your best move. A clean game has only good ones.
 */
export function reviewMoments(review: Pick<Review, "moves" | "evals">, lesson: Pick<Lesson, "side" | "turningPoints" | "best">, beginner = false): Moment[] {
  const mistakes = beginner ? beginnerMistakes(review, lesson.side) : [];
  const points: Moment[] = mistakes.length ? mistakes : lesson.turningPoints;
  const out = points.map((t) => {
    const escaped = t.kind === "mistake" ? escape(review, t.ply) : undefined;
    return escaped ? { ...t, escaped } : t;
  });
  if (lesson.best && !out.some((m) => m.ply === lesson.best!.ply)) out.push(lesson.best);
  return beginner ? out.map((m) => (m.plain ? m : { ...m, plain: plainFor(review, m.ply) })) : out;
}

/** "23.Rxc7" or "Rxc7" as words, for a player just starting. */
export const inPlainWords = (label: string) => sanWords(label.replace(/^\d+(\.|…)\s*/, ""));

/** "Move 22: knight to d6, check": a moment's name for a player just starting. */
export const plainLabel = (m: Pick<Moment, "fen" | "played">) => `Move ${m.fen.split(" ")[5]}: ${sanWords(m.played.san)}`;

/** What a player just starting takes away: the habit behind the moment that taught the most, and that moment. */
export function plainTakeaway(moments: Moment[], theme?: Theme | "clean"): Habit & { from?: Moment } {
  const mistakes = moments.filter((m) => m.kind === "mistake" && m.plain);
  if (!mistakes.length) return habitFor("quiet", theme);
  const from = mistakes.reduce((a, b) => (teaches(b) > teaches(a) ? b : a));
  return { ...habitFor(from.plain!.topic, from.theme), from };
}

export const STATES = ["losing", "worse", "about level", "better", "winning"] as const;
export const stateOf = (win: number) => (win >= 90 ? 4 : win >= 65 ? 3 : win > 35 ? 2 : win > 10 ? 1 : 0);

/** What a mistake did to the game, without saying what was better: "From winning to worse". */
export function swing(m: Pick<Moment, "kind" | "cls" | "winBefore" | "winAfter" | "escaped">): string {
  if (m.kind === "highlight") return m.cls === "brilliant" ? "A sound sacrifice" : "The only good move";
  const a = stateOf(m.winBefore);
  const b = stateOf(m.winAfter);
  const what =
    a !== b
      ? `From ${STATES[a]} to ${STATES[b]}`
      : a === 2
        ? "Gave some ground in a level game"
        : a > 2
          ? "Gave away part of your lead"
          : "Made a hard position harder";
  return m.escaped ? `${what}, but they missed it` : what;
}

/** What to look for, before you try. */
export function prompt(m: Pick<Moment, "kind" | "winBefore">): string {
  if (m.kind === "highlight") return "You found a strong move here. Find it again.";
  const s = stateOf(m.winBefore);
  if (s === 4) return "You're winning here. Keep the win.";
  if (s === 3) return "You're better here. Keep your lead.";
  if (s === 2) return "The game is about level. Find a better move.";
  return "You're under pressure. Find the best defence.";
}

const NUDGE: Record<Theme, string> = {
  "loose-piece": "Check which of your pieces isn't protected.",
  fork: "Look for enemy moves that hit two of your pieces at once.",
  pin: "Look along the lines to your king and queen.",
  skewer: "Look along the lines to your king and queen.",
  "back-rank": "Does your king have a way out?",
  "king-attack": "Look at your opponent's checks first.",
  "missed-tactic": "There's something here for you. Go through your checks and captures.",
  "bad-trade": "Before you capture, count who can take back.",
  "king-safety": "Think about the cover in front of your king.",
  pawns: "Think about which pawns end up weak.",
  activity: "Which of your pieces is doing the least?",
  development: "Think about pieces still at home, and your king.",
  "endgame-king": "Think about what your king can do.",
  prophylaxis: "What does your opponent want to do next?",
};

/** The first hint: where to look, not what to play. */
export function nudge(m: Pick<Moment, "kind" | "cls" | "theme" | "played" | "plain" | "answer">): string {
  if (m.kind === "highlight") return m.cls === "brilliant" ? "It gives something up." : "Only one move works here.";
  const hint = m.plain && plainHint(m.plain.topic, m.answer?.san);
  if (hint) return hint;
  if (m.theme === "bad-trade" && !m.played.san.includes("x")) return "Your move lost something. Look at what they can take next.";
  return NUDGE[m.theme ?? "prophylaxis"];
}

/** The game in two lines: how the opening went, and the move that changed the most. */
export function story(
  review: Pick<Review, "moves" | "evals">,
  lesson: Pick<Lesson, "side"> & Partial<Pick<Lesson, "result">>,
  moments: Moment[],
  who?: string,
  beginner = false,
): string {
  const parts: string[] = [];
  const next = review.moves.findIndex((m) => m.phase !== "opening"); // the first move after the opening
  const opened = next > 0 ? stateOf(forSide(review.evals[next], lesson.side)) : undefined;
  if (opened !== undefined) parts.push(`${who ?? "You"} came out of the opening ${STATES[opened]}.`);
  const bad = moments.filter((m) => m.kind === "mistake");
  if (bad.length) {
    const worst = bad.reduce((a, b) => (b.winBefore - b.winAfter > a.winBefore - a.winAfter ? b : a));
    const at = beginner ? `move ${worst.fen.split(" ")[5]}` : `${worst.label}${worst.mark}`;
    const [a, b] = [stateOf(worst.winBefore), stateOf(worst.winAfter)];
    const were = who ? `${who} was` : "You were";
    const later = worst.ply - 1 > next; // the opening's own mistake has been told
    if (a >= 3 && b < a) parts.push(`${were} ${STATES[a]} until ${at}. ${b <= 2 ? "That one move gave it away" : "That one move gave part of it back"}${worst.escaped ? ", but they missed it" : ""}.`);
    else if (a === 2 && b < 2) parts.push(`${later && opened === 2 ? "It stayed level" : "The game was level"} until ${at}${worst.escaped ? ", and even that they missed" : ""}.`);
    else if (a < 2) parts.push(`${were} already under pressure when ${at} made it worse.`);
    else parts.push(`The game turned on ${at}.`);
    if (lesson.result === "won" && b < 2) parts.push(`${who ?? "You"} still turned it round and won.`);
  } else parts.push(`No mistake of ${who ? `${who}’s` : "yours"} changed the game.`);
  return parts.join(" ");
}

/** Whether a note names the move to find, at its own move number ("42…Kd8"). */
export const namesAnswer = (note: string, m: Pick<Moment, "fen" | "answer">) => {
  const label = m.answer && plyLabel(pliesBefore(m.fen) + 1, m.answer.san);
  return !!label && new RegExp(`(?<!\\d)${label.replace(/[.+=#]/g, "\\$&")}(?![\\w])`).test(note);
};

export type TryVerdict = {
  ok: boolean;
  /** What to say about the move. */
  message: string;
  /** The opponent's best answer to a wrong try (UCI), to play on the board. */
  reply?: string;
};

/** "Qc2 works too.", or "Queen to c2 works too." for a player just starting. */
export function worksToo(san: string, beginner = false) {
  const said = beginner ? sanWords(san) : san;
  return `${said.charAt(0).toUpperCase()}${said.slice(1)} works too.`;
}

/** How much of your winning chances a try may cost and still count as found (a "good" move or better). */
const GOOD_ENOUGH = 5;

/**
 * Judges a try that isn't the engine's first choice, from the engine's view of the position after it.
 * Any move that keeps your chances counts. A wrong one gets what it allows, from the same rules as the
 * notes, but never the answer. Null when the move can't be played.
 */
export function judgeTry(m: Moment, before: PositionEval, uci: string, after: PositionEval, beginner = false): TryVerdict | null {
  const move = playLine(before.fen, [uci], 1)[0];
  if (!move) return null;
  const winBefore = forSide(before, move.color);
  const winAfter = forSide(after, move.color);
  const again = m.kind === "mistake" && uci === m.played.uci;
  if (!again && winBefore - winAfter < GOOD_ENOUGH && (m.kind === "highlight" || winAfter > m.winAfter)) return { ok: true, message: worksToo(move.san, beginner) };

  const reply = after.pv[0] ?? after.best;
  if (beginner) {
    const { problem } = plainNote({ move, before, after, winBefore, winAfter });
    return { ok: false, message: `${again ? "That's what you played. " : ""}${problem || "There's a better move."}`, reply };
  }
  const said = explainMove({ move, before, after, winBefore, winAfter }).problem;
  // "42…Kd8" gives the answer away; the same king move later in a line (43.Nb5+ Kd8) doesn't.
  const gives = !!m.answer && namesAnswer(said, m);
  const answer = reply ? playLine(after.fen, [reply], 1)[0] : undefined;
  const plain = answer ? `After ${plyLabel(pliesBefore(after.fen) + 1, answer.san)}, ${standing(winAfter, move.color, move.color)}.` : "There's a better move.";
  return { ok: false, message: `${again ? "That's what you played. " : ""}${said && !gives ? said : plain}`, reply };
}
