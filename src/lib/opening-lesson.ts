// Opening lessons: build the opening move by move, see what happens after each reply, play through a
// famous game, then your own games with it. The lessons themselves are in opening-lessons/.
import { Chess } from "chess.js";
import type { FamousGame, LessonBranch, LessonMove, OpeningLesson } from "./opening-lessons/types";
import { moveLabel } from "./opening-trainer";
import { bookGames } from "./openings";
import type { Side } from "./types";

export type LineMove = {
  /** 0-based from move 1 of the game. */
  ply: number;
  san: string;
  uci: string;
  /** "3.Bc4", "3…Nf6". */
  label: string;
  note?: string;
  mistake?: boolean;
  color: Side;
  before: string;
  after: string;
};

/** Plays moves out from the start position, keeping only those from `from` on. */
function playOut(moves: { san: string; note?: string; mistake?: boolean }[], from = 0): LineMove[] {
  const c = new Chess();
  return moves
    .map(({ san, note, mistake }, ply) => {
      const m = c.move(san);
      return { ply, san: m.san, uci: m.lan, label: moveLabel(ply, m.san), note, mistake, color: m.color, before: m.before, after: m.after };
    })
    .slice(from);
}
const plain = ([san, note, mark]: LessonMove) => ({ san, note, mistake: mark === "mistake" });

export const learnLine = (l: OpeningLesson) => playOut(l.learn.map(plain));
export const branchLine = (l: OpeningLesson, b: LessonBranch) => playOut([...l.learn, ...b.moves].map(plain), l.learn.length);
export const gameLine = (g: FamousGame) => playOut(g.moves.split(" ").map((san, i) => ({ san, note: g.notes[i + 1] })));

// ---- Steps ---------------------------------------------------------------------------------------

export type LessonStep = { key: string; kind: "build" | "branch" | "game"; title: string; detail: string; branch?: LessonBranch };

/** The lesson's steps in order. Keys are saved with your progress. */
export function lessonSteps(l: OpeningLesson, name: string): LessonStep[] {
  const reply = (b: LessonBranch) => moveLabel(l.learn.length, b.moves[0][0]);
  return [
    { key: "build", kind: "build", title: `Build the ${name}`, detail: "Move by move, then from memory" },
    ...l.branches.map((b): LessonStep => ({ key: `branch:${b.id}`, kind: "branch", title: `${reply(b)}: ${b.name}`, detail: b.hint, branch: b })),
    { key: "game", kind: "game", title: l.game.name, detail: `${surname(l.game.white)}–${surname(l.game.black)}, ${l.game.event} ${l.game.year}` },
  ];
}
export const surname = (name: string) => name.split(" ").at(-1)!;

/** How often each reply is played, 0–100, from the opening book's games. Undefined when too few were counted. */
export function replyShares(l: OpeningLesson): Record<string, number> | undefined {
  const c = new Chess(learnLine(l).at(-1)!.after);
  const after = Object.fromEntries(c.moves({ verbose: true }).map((m) => [m.san, bookGames(m.after)]));
  // Other move orders reach some replies too, so the replies can add up to more than the position.
  const total = Math.max(
    bookGames(c.fen()),
    Object.values(after).reduce((a, b) => a + b, 0)
  );
  if (total < 30) return undefined;
  return Object.fromEntries(Object.entries(after).map(([san, n]) => [san, Math.round((100 * n) / total)]));
}

// ---- Your games ----------------------------------------------------------------------------------

export type PlayedGame = { id: string; pgn: string; side?: Side; outcome?: "win" | "loss" | "draw"; endTime: number };
export type Score = { win: number; draw: number; loss: number };
export type YourBranch = Score & {
  /** Undefined for replies the lesson has no line for. */
  branch?: LessonBranch;
  /** Newest first. */
  games: string[];
  /** Where you most often left the lesson's line: "4.Nc3", in how many games, and the first such game's ply (0-based). */
  left?: { label: string; ply: number; games: number };
};
export type YourOpening = Score & { games: string[]; branches: YourBranch[] };

const bare = (san: string) => san.replace(/[+#?!]/g, "");

/** The first `max` moves of a PGN as bare SAN, without playing them. Null when it starts elsewhere. */
export function firstMoves(pgn: string, max: number): string[] | null {
  if (/^\s*\[(FEN|SetUp)\s/m.test(pgn)) return null;
  const text = pgn
    .replace(/^\s*\[\w+\s+"[^\n]*\]\s*$/gm, "")
    .trimStart()
    .slice(0, 5000) // plenty for an opening, clock times and all
    .replace(/\{[^}]*\}/g, " ")
    .replace(/\([^()]*\)/g, " ");
  const out: string[] = [];
  for (const t of text.split(/\s+/)) {
    const san = bare(t.replace(/^\d+\.+/, ""));
    if (!/^([KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](=[QRBN])?|O-O(-O)?)$/.test(san)) continue;
    out.push(san);
    if (out.length === max) break;
  }
  return out;
}

const read = new Map<string, string[] | null>();
/** A saved game's opening moves, read once. */
function openingMoves(g: PlayedGame) {
  if (!read.has(g.id)) read.set(g.id, firstMoves(g.pgn, 24));
  return read.get(g.id)!;
}

const every = (moves: string[], start: 0 | 1) => moves.filter((_, i) => i % 2 === start).sort().join(" ");
const tally = (gs: PlayedGame[]): Score => ({
  win: gs.filter((g) => g.outcome === "win").length,
  draw: gs.filter((g) => g.outcome === "draw").length,
  loss: gs.filter((g) => g.outcome === "loss").length,
});

/** Whether these moves reach the lesson's position and go on, the opening's own moves in any order. */
function reaches(l: OpeningLesson, moves: string[]) {
  const n = l.learn.length;
  if (moves.length <= n) return false;
  const learn = l.learn.map(([san]) => bare(san));
  const head = moves.slice(0, n);
  return every(head, 0) === every(learn, 0) && every(head, 1) === every(learn, 1);
}

/** Per lesson, how many of your games from its side reached it: { italian: 9 }. */
export function openingCounts(lessons: OpeningLesson[], games: PlayedGame[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const g of games) {
    const moves = openingMoves(g);
    if (!moves) continue;
    for (const l of lessons) if (g.side === l.side && reaches(l, moves)) out[l.id] = (out[l.id] ?? 0) + 1;
  }
  return out;
}

/** Openings to start with when nothing says otherwise: common at club level, with a plan you can repeat. */
export const FIRST_OPENINGS = ["italian", "london", "caro-kann", "scandinavian", "qgd", "kings-indian"];

/** The ones to show a player choosing a first opening, and why, in a sentence that needs no other opening. */
export const START_WITH: Record<string, string> = {
  italian: "Bring out your knight and bishop fast, then aim at the pawn beside the king.",
  london: "The same few safe moves, whatever Black does.",
  "caro-kann": "A solid answer to pawn to e4. Your king gets safe and stays safe.",
  slav: "A solid answer to pawn to d4. Hold the centre and get your bishop out.",
};

/** Steps done, by lesson: when each was finished (ms). */
export type LessonProgress = Record<string, Record<string, number>>;

/**
 * The lesson to go on with: the one you last worked on and haven't finished, else the unfinished one
 * you play most, else the first of FIRST_OPENINGS.
 */
export function nextOpening(ids: string[], progress: LessonProgress, isDone: (id: string) => boolean, played: Record<string, number>): { id: string; started: boolean } | undefined {
  const open = ids.filter((id) => !isDone(id));
  const last = (id: string) => Math.max(0, ...Object.values(progress[id] ?? {}));
  const started = open.filter((id) => last(id) > 0).sort((a, b) => last(b) - last(a))[0];
  if (started) return { id: started, started: true };
  const most = open.filter((id) => (played[id] ?? 0) >= 2).sort((a, b) => played[b] - played[a])[0];
  const id = most ?? FIRST_OPENINGS.find((x) => open.includes(x));
  return id ? { id, started: false } : undefined;
}

/**
 * Your games that reached the opening from the lesson's side, by the reply you met: how they went and
 * where you left the lesson's line. The opening's own moves may come in any order.
 */
export function yourOpening(l: OpeningLesson, games: PlayedGame[]): YourOpening {
  const n = l.learn.length;
  const by = new Map<LessonBranch | undefined, { g: PlayedGame; left?: { ply: number; san: string } }[]>();
  const mine: PlayedGame[] = [];
  for (const g of [...games].sort((a, b) => b.endTime - a.endTime)) {
    if (g.side !== l.side) continue;
    const moves = openingMoves(g);
    if (!moves || !reaches(l, moves)) continue;
    const rest = moves.slice(n);
    // The branch it follows furthest. The opponent's reply decides it, so none may fit.
    let best: { branch?: LessonBranch; same: number } = { same: 0 };
    for (const branch of l.branches) {
      const line = branch.moves.map(([san]) => bare(san));
      let same = 0;
      while (same < line.length && same < rest.length && line[same] === rest[same]) same++;
      if (same > best.same) best = { branch, same };
    }
    const { branch, same } = best;
    // Odd: the opponent's reply matched and yours didn't.
    const left = branch && same % 2 === 1 && same < rest.length && same < branch.moves.length ? { ply: n + same, san: rest[same] } : undefined;
    by.set(branch, [...(by.get(branch) ?? []), { g, left }]);
    mine.push(g);
  }
  const branches = [...by].map(([branch, list]): YourBranch => {
    const lefts = new Map<string, { label: string; ply: number; games: number }>();
    for (const { left } of list) {
      if (!left) continue;
      const label = moveLabel(left.ply, left.san);
      lefts.set(label, { label, ply: left.ply, games: (lefts.get(label)?.games ?? 0) + 1 });
    }
    const left = [...lefts.values()].sort((a, b) => b.games - a.games)[0];
    return { ...tally(list.map((x) => x.g)), branch, games: list.map((x) => x.g.id), left };
  });
  branches.sort((a, b) => Number(!a.branch) - Number(!b.branch) || b.games.length - a.games.length);
  return { ...tally(mine), games: mine.map((g) => g.id), branches };
}

/** Changes when anything the engine checked does (the notes can be reworded freely). */
export function lessonKey(l: OpeningLesson) {
  const line = (ms: LessonMove[]) => ms.map(([san, , mark]) => san + (mark ? "?" : "")).join(" ");
  return [l.side, line(l.learn), ...l.branches.map((b) => line(b.moves)), l.game.moves, l.game.ask.ply].join("|");
}
