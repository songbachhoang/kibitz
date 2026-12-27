import { Chess } from "chess.js";
import { describe, expect, it } from "vitest";
import {
  betterMove,
  CONFIRM,
  fenAfter,
  isLinePick,
  keepLineGames,
  lineGame,
  lineMistakes,
  lineNote,
  lineRows,
  lineView,
  LOOK,
  nextRun,
  nth,
  openSpots,
  pathText,
  practiceItems,
  practicePuzzle,
  spotsOf,
  toCheck,
  usual,
  type LineEvals,
  type LineGame,
  type LinePicks,
} from "./lines";
import { fixTitle, habitTitle, whyNot, whyThis } from "./line-notes";
import { positionKey } from "./position-key.mjs";
import type { PositionEval, Side } from "./types";

const DAY = 86_400_000;
const NOW = new Date(2026, 11, 27, 12).getTime();
let n = 0;
const game = (moves: string, side: Side = "b", end = NOW - 1000 * ++n, result = "0-1"): LineGame => {
  const sans = moves.split(" ");
  const pgn = sans.map((m, i) => (i % 2 ? m : `${i / 2 + 1}. ${m}`)).join(" ");
  return lineGame({ id: `g${++n}`, source: "chesscom", pgn: `${pgn} ${result}`, white: "a", black: "b", result, endTime: end }, side)!;
};
const times = (count: number, moves: string, side?: Side) => Array.from({ length: count }, () => game(moves, side));
const keyOf = (path: string) => positionKey(fenAfter(path ? path.split(" ") : []));

/** An eval per path, White's centipawns; `best` in SAN. */
const evals = (rows: [string, number, string?, string[]?][], depth = CONFIRM): LineEvals =>
  Object.fromEntries(
    rows.map(([path, cp, best, pv]) => {
      const fen = fenAfter(path ? path.split(" ") : []);
      const uci = best && new Chess(fen).move(best).lan;
      return [positionKey(fen), { fen, cp, best: uci, pv: pv ?? (uci ? [uci] : []), depth } satisfies PositionEval];
    }),
  );

const QF6 = "e4 e5 Nf3 Qf6";
const qf6 = [...times(6, `${QF6} Nc3 c6 d4`), ...times(2, "e4 e5 Nf3 Nc6 Bb5 a6")];
const QF6_EVALS = evals([
  ["e4 e5 Nf3", 30, "Nc6"],
  [QF6, 124, "Nc3"],
  ["e4 e5 Nf3 Nc6", 33, "Bb5"],
  ["e4 e5", 30, "Nf3"],
  ["e4", 30, "e5"],
]);

describe("games", () => {
  it("keeps the first ten moves each and a key per position", () => {
    const g = game("e4 e5 Nf3 Nc6");
    expect(g.moves).toBe("e4 e5 Nf3 Nc6");
    expect(g.keys.split(" ")).toHaveLength(5);
    expect(g.out).toBe("win");
    const walked = new Map();
    const meta = { id: "x", source: "chesscom" as const, pgn: "1. e4 e5 2. Nf3 Nc6 1-0", white: "", black: "", result: "1-0", endTime: 1 };
    const once = lineGame(meta, "w", walked);
    expect(lineGame({ ...meta, pgn: "1. e4 e5 2. Nf3 Nf6 1-0" }, "w", walked)!.keys.split(" ").slice(0, 4)).toEqual(once!.keys.split(" ").slice(0, 4));
    expect(lineGame({ ...meta, pgn: "1. e4 e5 2. Nf3 Nf6 1-0" }, "w", walked)!.keys).toBe(lineGame({ ...meta, pgn: "1. e4 e5 2. Nf3 Nf6 1-0" }, "w")!.keys);
  });
  it("leaves out Chess960, set-up positions and games you never moved in", () => {
    const meta = { id: "x", source: "lichess" as const, pgn: "1. e4 1-0", white: "", black: "", result: "1-0", endTime: 1 };
    expect(lineGame(meta, "b")).toBeUndefined();
    expect(lineGame(meta, "w")).toBeDefined();
    expect(lineGame({ ...meta, variant: "chess960" }, "w")).toBeUndefined();
    expect(lineGame({ ...meta, pgn: '[FEN "4k3/8/8/8/8/8/8/4K2R w K - 0 1"]\n\n1. O-O 1-0' }, "w")).toBeUndefined();
  });
  it("keeps the newest of the last three months, each once", () => {
    const old = game("e4 e5", "b", NOW - 100 * DAY);
    const many = Array.from({ length: 220 }, (_, i) => game("e4 e5", "b", NOW - i * 1000));
    const kept = keepLineGames([old, ...many, many[0]], NOW);
    expect(kept).toHaveLength(200);
    expect(kept[0]).toBe(many[0]);
    expect(kept).not.toContain(old);
  });
});

describe("positions", () => {
  it("puts two move orders into one position", () => {
    const { yours } = spotsOf([game("d4 d5 c4 e6 Nc3"), game("d4 e6 c4 d5 Nc3")]);
    expect(yours.get(keyOf("d4 d5 c4 e6 Nc3"))).toBeUndefined(); // nobody moved from it
    const { theirs } = spotsOf([game("d4 d5 c4 e6 Nc3"), game("d4 e6 c4 d5 Nc3")]);
    expect(theirs.get(keyOf("d4 d5 c4 e6"))).toMatchObject({ games: 2, ply: 4 });
  });
  it("counts a game once where it came back to a position", () => {
    const { yours } = spotsOf([game("Nf3 Nf6 Ng1 Ng8 Nf3 Nf6")]);
    expect(yours.get(keyOf("Nf3"))!.games).toBe(1);
  });
  it("knows what you usually play, and what you chose", () => {
    const spot = spotsOf(qf6).yours.get(keyOf("e4 e5 Nf3"));
    expect(usual(spot, {})).toEqual({ san: "Qf6", picked: false });
    expect(usual(spot, { [spot!.key]: { san: "Nc6", path: ["e4", "e5", "Nf3"], at: 1 } })).toEqual({ san: "Nc6", picked: true });
    expect(usual(spotsOf([...times(3, "e4 e5"), ...times(3, "e4 c5")]).yours.get(keyOf("e4")), {})).toBeUndefined();
  });
});

describe("what to look at", () => {
  it("looks quickly first, then deeper at what seems to cost you and its replacements", () => {
    const spots = spotsOf(qf6);
    const first = toCheck(spots, {});
    expect(first.length).toBeGreaterThan(0);
    expect(first.every((c) => c.depth === LOOK)).toBe(true);
    const quick = Object.fromEntries(first.map((c) => [c.key, { fen: c.fen, cp: c.key === keyOf(QF6) ? 124 : 30, pv: [], depth: LOOK }]));
    const second = toCheck(spots, quick);
    expect(second.every((c) => c.depth === CONFIRM)).toBe(true);
    const keys = second.map((c) => c.key);
    expect(keys).toEqual(expect.arrayContaining([keyOf("e4 e5 Nf3"), keyOf(QF6), keyOf("e4 e5 Nf3 Nc6")]));
    const done = { ...quick, ...Object.fromEntries(second.map((c) => [c.key, { ...quick[c.key], fen: c.fen, cp: c.key === keyOf(QF6) ? 124 : 30, pv: [], depth: CONFIRM }])) };
    expect(toCheck(spots, done)).toEqual([]);
  });
});

describe("mistakes", () => {
  it("leaves a gambit alone until it loses a lot, as it's a choice", () => {
    const games = times(4, "e4 e5 f4 exf4 Nf3", "w");
    const at = (cp: number) => lineMistakes(games, spotsOf(games), evals([["e4 e5", 30, "Nf3"], ["e4 e5 f4", cp, "exf4"], ["e4 e5 Nf3", 30, "Nc6"], ["e4", 30, "e5"], ["", 30, "e4"]]), {}).map((m) => m.move.san);
    expect(at(-60)).toEqual([]);
    expect(at(-150)).toEqual(["f4"]);
  });
  it("says how often in the title", () => {
    const title = (games: number, of: number, beginner = false) => habitTitle({ spot: { ply: 2, games: of }, move: { san: "f4", games } } as never, beginner);
    expect(title(4, 4)).toBe("You keep playing 2.f4");
    expect(title(3, 59)).toBe("You sometimes play 2.f4");
    expect(title(3, 59, true)).toBe("You sometimes play pawn to f4");
  });
  const spots = spotsOf(qf6);
  it("finds the move you repeat that costs you, and what to play", () => {
    const [m, ...rest] = lineMistakes(qf6, spots, QF6_EVALS, {});
    expect(rest).toEqual([]);
    expect(m).toMatchObject({ better: "Nc6", move: { san: "Qf6", games: 6 } });
    expect(m.loss).toBeGreaterThan(7);
  });
  it("waits for the deeper look, and for three games", () => {
    expect(lineMistakes(qf6, spots, evals([["e4 e5 Nf3", 30, "Nc6"], [QF6, 124]], LOOK), {})).toEqual([]);
    const two = times(2, `${QF6} Nc3 c6`);
    expect(lineMistakes(two, spotsOf(two), QF6_EVALS, {})).toEqual([]);
  });
  it("says nothing about a move you want to keep, or have replaced", () => {
    const key = keyOf("e4 e5 Nf3");
    const path = ["e4", "e5", "Nf3"];
    expect(lineMistakes(qf6, spots, QF6_EVALS, { [key]: { san: "Qf6", path, at: NOW, kept: true } }, true)).toEqual([]);
    const changed: LinePicks = { [key]: { san: "Nc6", path, at: NOW, was: "Qf6" } };
    expect(lineMistakes(qf6, spots, QF6_EVALS, changed)).toEqual([]);
    expect(lineMistakes(qf6, spots, QF6_EVALS, changed, true)).toHaveLength(1);
  });
  it("leaves out a mistake that comes from an earlier one, unless that one is kept", () => {
    const more = { ...QF6_EVALS, ...evals([[`${QF6} Nc3`, 124, "c6"], [`${QF6} Nc3 c6`, 260, "d4"]]) };
    expect(lineMistakes(qf6, spots, more, {}).map((m) => m.move.san)).toEqual(["Qf6"]);
    const kept: LinePicks = { [keyOf("e4 e5 Nf3")]: { san: "Qf6", path: ["e4", "e5", "Nf3"], at: NOW, kept: true } };
    const other = { ...more, ...evals([[`${QF6} Nc3`, 124, "Bb4"]]) };
    expect(lineMistakes(qf6, spots, other, kept).map((m) => m.move.san)).toEqual(["c6"]);
  });
  it("doesn't suggest giving a pawn away while something safe is as good", () => {
    const wayward = times(4, "e4 e5 Qh5 g6 Qxe5+ Qe7");
    const all = evals([
      ["e4 e5 Qh5", 0, "Nf6"],
      ["e4 e5 Qh5 g6", 520, "Qxe5+"],
      ["e4 e5 Qh5 Nf6", 0, "Qxe5+"],
      ["e4 e5 Qh5 Nc6", 5, "Bc4"],
    ]);
    const spot = spotsOf(wayward).yours.get(keyOf("e4 e5 Qh5"))!;
    expect(betterMove(spot, all, "g6")).toBe("Nc6");
  });
});

describe("no set answer", () => {
  const games = [...times(2, "e4 e5 Nc3 Nf6"), ...times(1, "e4 e5 Nc3 Bc5"), ...times(1, "e4 e5 Nc3 d6"), ...times(1, "e4 e5 Nc3 Nc6")];
  it("offers the moves that hold up", () => {
    const e = evals([["e4 e5 Nc3", 10, "Nf6"], ["e4 e5 Nc3 Nf6", 10], ["e4 e5 Nc3 Bc5", 20], ["e4 e5 Nc3 d6", 90], ["e4 e5 Nc3 Nc6", 15]]);
    const [o] = openSpots(spotsOf(games), e, {});
    expect(o.options[0]).toBe("Nf6");
    expect(o.options).not.toContain("d6");
    expect(openSpots(spotsOf(games), e, { [o.spot.key]: { san: "Nf6", path: o.spot.path, at: 1 } })).toEqual([]);
  });
});

describe("lines", () => {
  const games = [...times(4, "d4 d5 c4 c6 Nc3 dxc4"), ...times(3, "d4 d5 Nf3 c6 g3"), ...qf6, ...times(3, "e4 e5 Nf3 Nc6 Bb5 a6", "w")];
  const spots = spotsOf(games);
  it("lists what you play against each first move", () => {
    expect(lineRows(games, "b").map((r) => [r.path.join(" "), r.games])).toEqual([
      ["e4 e5", 8],
      ["d4 d5", 7],
    ]);
    expect(lineRows(games, "w").map((r) => r.path.join(" "))).toEqual(["e4 e5"]);
  });
  it("shows the replies you meet and how your answers hold up", () => {
    const e = { ...QF6_EVALS, ...evals([["d4 d5 c4", 25, "e6"], ["d4 d5 c4 c6", 30], ["d4 d5 Nf3", 20, "Nf6"], ["d4 d5 Nf3 c6", 28]]) };
    const v = lineView(["d4", "d5"], "b", games, spots, e, {}, []);
    expect(v).toMatchObject({ games: 7, win: 7, ply: 2, goOn: undefined });
    expect(v.replies.map((r) => [r.san, r.games, r.answer, r.state])).toEqual([
      ["c4", 4, "c6", "solid"],
      ["Nf3", 3, "c6", "solid"],
    ]);
    const bad = lineView(["e4", "e5"], "b", games, spots, e, {}, lineMistakes(games, spots, e, {}));
    expect(bad.replies[0]).toMatchObject({ san: "Nf3", state: "fix" });
  });
  it("goes on with your own move when it's your turn", () => {
    const v = lineView(["e4", "e5"], "w", games, spots, {}, {}, []);
    expect(v).toMatchObject({ goOn: "Nf3", ply: 3 });
    expect(v.replies.map((r) => r.san)).toEqual(["Nc6"]);
  });
});

describe("practice", () => {
  const key = keyOf("e4 e5 Nf3");
  const picks: LinePicks = { [key]: { san: "Nc6", path: ["e4", "e5", "Nf3"], at: NOW, was: "Qf6" } };
  const spots = spotsOf(times(6, `${QF6} Bc4 h6`));
  it("starts with the move you chose, then the replies you meet", () => {
    const items = practiceItems(spots, QF6_EVALS, picks, {}, NOW);
    expect(items[0]).toMatchObject({ key, answer: "Nc6", fresh: true, met: { games: 6, of: 6 } });
    expect(items[0].also).not.toContain("Qf6");
    expect(items[1].path.join(" ")).toBe("e4 e5 Nf3 Nc6 Bc4"); // 3.Bc4 is what they played after 2…Qf6 too
    const p = practicePuzzle(items[0]);
    expect(p).toMatchObject({ line: ["b8c6"], lastMove: "g1f3" });
  });
  it("forgets what came after the move you replaced", () => {
    const games = [...times(3, `${QF6} Bc4 h6`), ...times(2, `${QF6} Bc4 a6`)];
    const paths = practiceItems(spotsOf(games), QF6_EVALS, picks, {}, NOW, { path: ["e4", "e5", "Nf3"], side: "b" }).map((i) => i.path);
    expect(paths.some((p) => p[3] === "Qf6")).toBe(false);
  });
  it("leaves out what isn't back yet and what you always play", () => {
    const always = spotsOf(times(6, "d4 d5 c4 c6"));
    expect(practiceItems(always, {}, {}, {}, NOW)).toEqual([]);
    const runs = { [key]: { box: 1, due: NOW + DAY } };
    expect(practiceItems(spots, QF6_EVALS, picks, runs, NOW).map((i) => i.key)).not.toContain(key);
  });
  it("gives a line you ask for whole, without the mistakes in it", () => {
    const games = times(6, "d4 d5 c4 c6 Nc3 dxc4");
    const e = evals([["d4 d5 c4", 25, "e6"], ["d4 d5 c4 c6", 30], ["d4 d5 c4 c6 Nc3", 30, "Nf6"], ["d4 d5 c4 c6 Nc3 dxc4", 130]]);
    const items = practiceItems(spotsOf(games), e, {}, {}, NOW, { path: ["d4", "d5"], side: "b" });
    expect(items.map((i) => i.answer)).toEqual(["c6"]);
  });
  it("comes back later each time it goes right, tomorrow when it doesn't", () => {
    const one = nextRun(undefined, true, NOW);
    expect(one.box).toBe(0);
    expect(nextRun(one, true, NOW).due).toBeGreaterThan(one.due);
    expect(nextRun({ box: 4, due: 0 }, false, NOW)).toEqual({ box: 0, due: new Date(2026, 11, 30).getTime() });
  });
});

describe("the note in a review", () => {
  const last = game(`${QF6} Nc3 c6`, "b", NOW);
  const before = qf6;
  it("counts the same mistake", () => {
    expect(lineNote(last, before, QF6_EVALS, {}, () => 9)).toMatchObject({ kind: "again", played: "Qf6", better: "Nc6", count: 7 });
    const kept: LinePicks = { [keyOf("e4 e5 Nf3")]: { san: "Qf6", path: ["e4", "e5", "Nf3"], at: 1, kept: true } };
    expect(lineNote(last, before, QF6_EVALS, kept, () => 0)).toBeUndefined();
  });
  const usualGames = times(5, "e4 e5 Nf3 Nc6 Bb5 a6", "w");
  const other = game("e4 e5 Bc4 Nf6", "w", NOW + 1);
  it("says when you left your line, and whether it mattered", () => {
    expect(lineNote(other, usualGames, {}, {}, () => 1)).toMatchObject({ kind: "left", usual: "Nf3", played: "Bc4", times: 5, of: 5, fine: true });
    expect(lineNote(other, usualGames, {}, {}, () => 12)).toMatchObject({ kind: "left", fine: false });
    expect(lineNote(other, usualGames, {}, {}, () => 5)).toBeUndefined();
    expect(lineNote(other, usualGames, {}, {}, () => undefined)).toBeUndefined();
  });
  it("stays quiet about another first move, a line you hardly know, and games that came later", () => {
    expect(lineNote(game("d4 d5", "w", NOW + 1), usualGames, {}, {}, () => 1)).toBeUndefined();
    expect(lineNote(other, usualGames.slice(0, 3), {}, {}, () => 1)).toBeUndefined();
    expect(lineNote({ ...other, end: 1 }, usualGames, {}, {}, () => 1)).toBeUndefined();
  });
  it("doesn't send you back to a move that costs you", () => {
    const nc6 = game("e4 e5 Nf3 Nc6", "b", NOW + 1);
    const six = times(6, `${QF6} Nc3`);
    expect(lineNote(nc6, six, QF6_EVALS, {}, () => 0)).toBeUndefined();
  });
  it("numbers", () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 42, 111].map(nth)).toEqual(["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "42nd", "111th"]);
    expect(pathText(["e4", "e5", "Nf3"])).toBe("1.e4 e5 2.Nf3");
  });
});

describe("why", () => {
  const path = ["e4", "e5", "Nf3"];
  const at = (moves: string, cp: number, line: string): PositionEval => {
    const fen = fenAfter(moves.split(" "));
    const c = new Chess(fen);
    return { fen, cp, pv: line.split(" ").map((san) => c.move(san).lan), depth: CONFIRM };
  };
  it("sees the queen in the knight's way and what chases her", () => {
    const text = whyNot({ path, played: "Qf6", before: at("e4 e5 Nf3", 33, "Nc6 Bb5"), after: at(QF6, 124, "Nc3 c6 d4 exd4") });
    expect(text).toMatch(/^The queen comes out early and takes your knight’s best square\. White’s best answer is 3\.Nc3/);
    const chased = whyNot({ path, played: "Qf6", before: at("e4 e5 Nf3", 33, "Nc6 Bb5"), after: at(QF6, 124, "Nc3 Bc5 Nd5") });
    expect(chased).toContain("White plays 3.Nc3, then 4.Nd5 attacks her.");
    expect(whyThis(path, "Nc6", "Qf6")).toBe("It guards your pawn on e5, brings a knight out and keeps your queen safe at home.");
  });
  it("says a protected piece leaves when a pawn attacks it", () => {
    const caro = ["e4", "c6", "d4", "d5", "Nc3", "dxe4", "Nxe4", "Nf6", "Ng5", "h6"];
    expect(whyThis(caro, "N5f3", "Nxf7")).toBe("It gets your knight away from the pawn on h6, which attacks it.");
  });
  it("names what's lost when something is, in words for a beginner", () => {
    const text = whyNot({ path: ["e4", "e5", "Qh5"], played: "g6", before: at("e4 e5 Qh5", 0, "Nc6"), after: at("e4 e5 Qh5 g6", 520, "Qxe5+ Qe7 Qxh8 Nf6"), beginner: true });
    expect(text).toContain("rook");
    expect(text).not.toMatch(/Qx/);
  });
  it("titles", () => {
    expect(fixTitle(path, "Nc6")).toBe("After 2.Nf3, play 2…Nc6");
    expect(fixTitle(path, "Nc6", true)).toBe("After knight to f3, play knight to c6");
    expect(fixTitle([], "e4")).toBe("Open with 1.e4");
  });
  it("checks a saved choice can be played", () => {
    expect(isLinePick({ san: "Nc6", path, at: 1 })).toBe(true);
    expect(isLinePick({ san: "Nc3", path, at: 1 })).toBe(false);
    expect(isLinePick({ san: "e5", path: ["zz"], at: 1 })).toBe(false);
  });
});

describe("a move that gets chased", () => {
  it("names the piece when nothing before it has", () => {
    const path = ["e4", "e5", "Nf3", "Nc6"];
    const c = new Chess(fenAfter([...path, "Bd3"]));
    const after: PositionEval = { fen: c.fen(), cp: -60, pv: ["d5", "exd5", "Nb4"].map((san) => c.move(san).lan), depth: CONFIRM };
    const knight = whyNot({ path: ["d4", "d5"], played: "Bf4", before: { fen: fenAfter(["d4", "d5"]), cp: 30, pv: ["c2c4"], depth: CONFIRM }, after: { fen: fenAfter(["d4", "d5", "Bf4"]), cp: -40, pv: ["e7e5", "f4e5", "f7f6"], depth: CONFIRM } });
    expect(whyNot({ path, played: "Bd3", before: { fen: fenAfter(path), cp: 40, pv: ["f1b5"], depth: CONFIRM }, after })).toContain("stands in front of your d-pawn");
    expect(knight).not.toMatch(/^(White|Black)[^.]*attacks it/);
  });
});
