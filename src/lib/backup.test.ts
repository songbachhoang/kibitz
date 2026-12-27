import { expect, test } from "vitest";
import { describeBackup, joinDays, joinIdentity, joinPlaying, joinProgress, joinRecent, joinWeek, readBackup, switches, writeBackup, type Progress, type Saved } from "./backup";
import type { GameSummary } from "./pattern";
import { newGame } from "./play";
import { newCard, schedule } from "./srs";
import type { GameMeta } from "./types";
import { planWeek } from "./week";

const NOW = new Date(2026, 11, 23, 12).getTime();
const FEN = "4k3/8/8/8/8/8/8/3QK3 w - - 0 1";
const card = (id: string) => newCard({ id, puzzle: { id, fen: FEN, line: ["d1d7"] }, label: "1.Qd2?", game: "A vs B" }, "solved", NOW);
const lesson = (gameId: string, more: Partial<GameSummary> = {}): GameSummary => ({ gameId, endTime: 1, side: "w", title: "t", slips: [{ theme: "development", loss: 10 }] as GameSummary["slips"], ...more });
const empty = (): Progress => ({ deck: [], lessonGames: [], practice: {}, endgames: {}, drills: {}, traps: {}, basics: { lessons: {}, puzzles: {} }, openings: {}, lines: {}, lineRuns: {}, checks: {} });
const full = (): Progress => ({
  deck: [card("a"), card("b")],
  lessonGames: [lesson("g1", { tried: { 10: "solved" }, done: true })],
  practice: { development: { solved: ["p1", "p2"], firstTry: 1 } } as Progress["practice"],
  endgames: { "queen-mate": { tries: 3, doneAt: 50, bestMoves: 9 }, opposition: { tries: 1 } },
  drills: { "italian:w": { runs: 4, clean: 2, plies: 8 } },
  traps: { legal: { found: true, firstTry: false, at: 5 } },
  basics: { lessons: { rook: { at: 7, moves: 4 } }, puzzles: { "mate-in-1": { solved: ["e1"], firstTry: 1 } } },
  openings: { italian: { build: 100 } },
  lines: { abc: { san: "Nc6", path: ["e4", "e5", "Nf3"], at: 100, was: "Qf6" } },
  lineRuns: { abc: { box: 1, due: 500 } },
  checks: { "g1:24": { right: false, at: 300 } },
});
const week = (start: string) => planWeek({ start, level: "club", focus: { theme: "fork" }, counts: { "theme:fork": 4 }, left: { theme: 20 } });
const saved = (more: Partial<Saved> = {}): Saved => ({
  identity: { chesscom: "Hikaru", ratedLevel: "club" },
  progress: full(),
  days: ["2026-12-21", "2026-12-22"],
  recent: [{ kind: "trap", id: "legal", at: 9 }],
  playing: [{ ...newGame({ bot: "800", side: "w" }, NOW), moves: ["e2e4"] }],
  prefs: { bot: "800", side: "random" },
  week: week("2026-12-21"),
  ...more,
});
const meta: GameMeta = { id: "g1", source: "chesscom", pgn: "1. e4 e5 *", white: "Hikaru", black: "“Quote\"", result: "1-0", endTime: 1 };
const move = { ply: 1, san: "e4", uci: "e2e4", color: "w", cls: "book", winBefore: 50, winAfter: 50, loss: 0, accuracy: 100, phase: "opening" };
const review = { depth: 14, evals: [FEN, FEN].map((fen) => ({ fen, cp: 20, pv: ["e2e4"], depth: 14 })), moves: [move], accuracy: { w: 90, b: null }, analysedAt: 1 };
const file = (s = saved()) => writeBackup(s, [{ meta: JSON.stringify(meta), review: JSON.stringify(review) }, { meta: JSON.stringify({ ...meta, id: "g2" }), review: null }], NOW);

test("a backup reads back as it was written", () => {
  const s = saved();
  const b = readBackup(file(s));
  // Through JSON, as undefined fields aren't written.
  expect(JSON.parse(JSON.stringify(b))).toEqual(JSON.parse(JSON.stringify({ ...s, at: NOW, games: [{ meta, review }, { meta: { ...meta, id: "g2" } }] })));
});

test("a phone with nothing on it backs up and reads back", () => {
  const b = readBackup(writeBackup({ identity: {}, progress: empty(), days: [], recent: [], playing: [], prefs: {} }, [], NOW));
  expect(b.games).toEqual([]);
  expect(describeBackup(b)).toBe("your settings");
});

test("other files, cut-off files and newer backups are refused with a reason", () => {
  for (const text of ["", "hello", "[]", "null", '{"app":"other","version":1}', file().slice(0, -30)]) expect(() => readBackup(text)).toThrow(/isn't a Matewise backup/);
  expect(() => readBackup('{"app":"matewise","version":2}')).toThrow(/newer version/);
});

test("damaged entries are left out, the rest is kept", () => {
  const x = JSON.parse(file());
  x.progress.deck[0] = { id: "a", puzzle: null };
  x.progress.deck[1].box = 99;
  x.progress.endgames.opposition = "won";
  x.progress.practice = [1];
  x.progress.basics = null;
  x.days = ["yesterday", 4, "2026-12-22"];
  x.playing[0].bot = "nobody";
  x.games = [null, { meta: { id: "x" } }, { meta, review: "?" }];
  x.identity.ratedLevel = "grandmaster";
  const b = readBackup(JSON.stringify(x));
  expect(b.progress.deck).toEqual([]);
  expect(Object.keys(b.progress.endgames)).toEqual(["queen-mate"]);
  expect(b.progress.practice).toEqual({});
  expect(b.progress.basics).toEqual({ lessons: {}, puzzles: {} });
  expect(b.days).toEqual(["2026-12-22"]);
  expect(b.playing).toEqual([]);
  expect(b.games).toEqual([{ meta }]);
  expect(b.identity.ratedLevel).toBeUndefined();
});

test("a new phone gets everything, and restoring twice changes nothing", () => {
  expect(joinProgress(empty(), full())).toEqual(full());
  expect(joinProgress(full(), full())).toEqual(full());
});

test("where both phones know something, the further one counts", () => {
  const mine = full();
  const theirs = full();
  theirs.deck[0] = schedule(theirs.deck[0], "first-try", NOW);
  mine.deck[1] = schedule(mine.deck[1], "first-try", NOW);
  theirs.deck.push(card("c"));
  mine.lessonGames = [lesson("g1", { tried: { 10: "solved" }, done: false }), lesson("g3")];
  theirs.lessonGames = [lesson("g1", { tried: { 20: "revealed" }, done: false }), lesson("g4")];
  theirs.practice = { development: { solved: ["p2", "p3"], firstTry: 2 } } as Progress["practice"];
  theirs.endgames = { opposition: { tries: 2, doneAt: 80, bestMoves: 12 }, "queen-mate": { tries: 1, doneAt: 20, bestMoves: 11 } };
  theirs.drills = { "italian:w": { runs: 2, clean: 1, plies: 10 } };
  theirs.traps = { legal: { found: true, firstTry: true, at: 9 } };
  theirs.openings = { italian: { build: 90, main: 95 } };
  const j = joinProgress(mine, theirs);
  expect(j.deck).toEqual([theirs.deck[0], mine.deck[1], theirs.deck[2]]);
  expect(j.lessonGames.map((g) => g.gameId)).toEqual(["g1", "g3", "g4"]);
  expect(j.lessonGames[0].tried).toEqual({ 10: "solved", 20: "revealed" });
  expect(j.practice).toEqual({ development: { solved: ["p1", "p2", "p3"], firstTry: 2 } });
  expect(j.endgames).toEqual({ "queen-mate": { tries: 3, doneAt: 20, bestMoves: 9 }, opposition: { tries: 2, doneAt: 80, bestMoves: 12 } });
  expect(j.drills).toEqual({ "italian:w": { runs: 4, clean: 2, plies: 10 } });
  expect(j.traps.legal.firstTry).toBe(true);
  expect(j.openings).toEqual({ italian: { build: 100, main: 95 } });
});

test("a finished replay beats an unfinished one", () => {
  const open = { ...empty(), lessonGames: [lesson("g1", { tried: {}, done: false })] };
  const done = { ...empty(), lessonGames: [lesson("g1", { tried: { 4: "solved" }, done: true })] };
  expect(joinProgress(open, done)).toEqual(done);
  expect(joinProgress(done, open)).toEqual(done);
});

test("days join in order, without any after today", () => {
  expect(joinDays(["2026-12-20", "2026-12-23"], ["2026-12-19", "2026-12-20", "2026-12-24"], "2026-12-23")).toEqual(["2026-12-19", "2026-12-20", "2026-12-23"]);
});

test("recently opened: the newest time per item, newest first", () => {
  expect(joinRecent([{ kind: "trap", id: "a", at: 1 }], [{ kind: "trap", id: "a", at: 5 }, { kind: "theme", id: "a", at: 9 }]).map((r) => r.at)).toEqual([9, 5]);
});

test("a game that has ended doesn't come back as unfinished", () => {
  const g = (id: string, playedAt: number) => ({ ...newGame({ bot: "800", side: "w" as const }, 1), id, playedAt });
  expect(joinPlaying([g("a", 5)], [g("a", 9), g("b", 7), g("c", 8)], new Set(["b"]), 12).map((x) => [x.id, x.playedAt])).toEqual([["a", 9], ["c", 8]]);
});

test("usernames: the backup's win, the phone's fill the gaps, and a change is known beforehand", () => {
  expect(switches({ chesscom: "Hikaru" }, { chesscom: "hikaru", lichess: "x" })).toEqual([]);
  expect(switches({ chesscom: "Magnus" }, { chesscom: "Hikaru" })).toEqual(["chesscom"]);
  expect(joinIdentity({ lichess: "me", ratedLevel: "improving" }, { chesscom: "Hikaru", ratedLevel: "club", levelPick: "club" })).toMatchObject({ chesscom: "Hikaru", lichess: "me", ratedLevel: "improving", levelPick: "club" });
  expect(joinIdentity({ chesscom: "Magnus", ratedLevel: "improving" }, { chesscom: "Hikaru", ratedLevel: "club" }).ratedLevel).toBe("club");
});

test("says what a backup holds", () => {
  expect(describeBackup(readBackup(file()))).toBe("2 games, 2 moments to review, 3 puzzles, 2 lessons and 2 days of training");
});

test("what a screen couldn't show is left out: it would fail again at every launch", () => {
  const read = (change: (x: ReturnType<typeof JSON.parse>) => void) => {
    const x = JSON.parse(file());
    change(x);
    return readBackup(JSON.stringify(x));
  };
  for (const book of [{}, { plies: 2, moves: ["e4", "zz", "e5"] }]) {
    const [g] = read((x) => (x.progress.lessonGames[0].book = book)).progress.lessonGames;
    expect(g.gameId).toBe("g1");
    expect(g.book).toBeUndefined();
  }
  const book = { plies: 1, moves: ["e4", "a5"] };
  expect(read((x) => (x.progress.lessonGames[0].book = book)).progress.lessonGames[0].book).toEqual(book);
  // A theme from a later version.
  const later = read((x) => {
    x.progress.lessonGames[0].slips.push({ theme: "later", loss: 50 });
    x.progress.deck[0].theme = "later";
  }).progress;
  expect(later.lessonGames[0].slips.map((s) => s.theme)).toEqual(["development"]);
  expect(later.deck.map((c) => c.theme)).toEqual([undefined, undefined]);
  expect(read((x) => (x.games[0].meta.timeClass = 5)).games).toHaveLength(1);
  expect(read((x) => (x.playing[0].moves = ["zz"])).playing).toEqual([]);
  expect(read((x) => (x.playing[0].start = "junk")).playing).toEqual([]);
  expect(read((x) => (x.progress.deck[0].puzzle.fen = "junk")).progress.deck).toHaveLength(1);
  // A damaged review goes, its game stays.
  for (const bad of [{ accuracy: { w: {}, b: 1 } }, { moves: [null] }, { evals: [] }, { moves: [{ ...move, theme: "later" }] }]) {
    const [g] = read((x) => Object.assign(x.games[0].review, bad)).games;
    expect(g).toEqual({ meta });
  }
});

test("the week's plan comes along with the counts it started from", () => {
  const [old, now] = [week("2026-12-14"), week("2026-12-21")];
  expect(joinWeek(week("2026-12-21"), now)).toBe(now);
  expect(joinWeek(undefined, old)).toBe(old);
  expect(joinWeek(now, old)).toBeUndefined();
  expect(readBackup(file(saved({ week: { ...now, goals: [{ kind: "x" }] } as never }))).week).toBeUndefined();
  expect(readBackup(file(saved({ week: undefined }))).week).toBeUndefined();
});

test("the phone's own unfinished games all stay", () => {
  const games = (name: string, at: number) => Array.from({ length: 12 }, (_, i) => ({ ...newGame({ bot: "800", side: "w" as const }, 1), id: `${name}${i}`, playedAt: at + i }));
  const all = joinPlaying(games("mine", 0), games("theirs", 100), new Set(), 12);
  expect(all.every((g) => g.id.startsWith("mine"))).toBe(true);
  expect(joinPlaying(games("mine", 0).slice(0, 11), games("theirs", 100), new Set(), 12)[0].id).toBe("theirs11");
});

test("going back to following your rating isn't undone by an older backup", () => {
  expect(joinIdentity({ levelPick: null }, { levelPick: "club" }).levelPick).toBeNull();
  expect(joinIdentity({}, { levelPick: "club" }).levelPick).toBe("club");
});

test("your openings: a choice that can't be played is left out", () => {
  const lines = { good: full().lines.abc, bad: { san: "Nc3", path: ["e4", "e5", "Nf3"], at: 1 }, worse: { san: "e4", path: "e4", at: 1 } } as unknown as Progress["lines"];
  const back = readBackup(file(saved({ progress: { ...full(), lines, lineRuns: { a: { box: 99, due: 1 }, b: { box: 0, due: 1 } } } })));
  expect(Object.keys(back.progress.lines)).toEqual(["good"]);
  expect(Object.keys(back.progress.lineRuns)).toEqual(["b"]);
});

test("your openings: the later choice stands, and the practice that's further along", () => {
  const later: Progress = { ...full(), lines: { abc: { san: "Nf6", path: ["e4", "e5", "Nf3"], at: 200 } }, lineRuns: { abc: { box: 2, due: 900 } }, checks: { "g1:24": { right: true, at: 800 } } };
  for (const j of [joinProgress(full(), later), joinProgress(later, full())]) {
    expect(j.lines.abc.san).toBe("Nf6");
    expect(j.lineRuns.abc.box).toBe(2);
    expect(j.checks["g1:24"].right).toBe(true);
  }
});
