import { describe, expect, it } from "vitest";
import { boardOf, ending, helpUsed, newGame, takeBack, toMeta, worthKeeping, yourMoves, type PlayGame } from "./play";
import { parseGame } from "./pgn";

const NOW = Date.UTC(2026, 11, 23, 12);
const game = (over: Partial<PlayGame> = {}): PlayGame => ({ ...newGame({ bot: "1200", side: "w" }, NOW), ...over });
const ITALIAN = ["e2e4", "e7e5", "g1f3", "b8c6", "f1c4"];

describe("ending", () => {
  it("goes on until it's over", () => expect(ending(game({ moves: ITALIAN }))).toBeUndefined());
  it("tells you who mated whom", () => {
    const fools = ["f2f3", "e7e5", "g2g4", "d8h4"];
    expect(ending(game({ moves: fools }))).toMatchObject({ outcome: "lost", result: "0-1", title: "Bot 1200 won" });
    expect(ending(game({ moves: fools, side: "b" }))).toMatchObject({ outcome: "won", result: "0-1", title: "You won" });
  });
  it("counts resigning as a loss for your side", () => {
    expect(ending(game({ resigned: true }))?.result).toBe("0-1");
    expect(ending(game({ resigned: true, side: "b" }))?.result).toBe("1-0");
  });
  it("sees a position come up three times", () => {
    const shuffle = ["g1f3", "g8f6", "f3g1", "f6g8"];
    expect(ending(game({ moves: [...shuffle, ...shuffle] }))).toMatchObject({ outcome: "drew", detail: expect.stringContaining("three times") });
  });
  it("names stalemate and bare kings", () => {
    expect(ending(game({ start: "7k/5Q2/6K1/8/8/8/8/8 b - - 0 1" }))?.detail).toContain("Stalemate: the bot has");
    expect(ending(game({ start: "7k/8/6K1/8/8/8/8/8 w - - 0 1" }))?.detail).toContain("enough pieces");
  });
});

describe("taking back", () => {
  it("undoes the bot's reply and your move", () => {
    const g = takeBack(game({ moves: ["e2e4", "e7e5"] }));
    expect(g.moves).toEqual([]);
    expect(g.undos).toBe(1);
  });
  it("undoes just your move when the bot hasn't answered", () => expect(takeBack(game({ moves: ["e2e4", "e7e5", "g1f3"] })).moves).toEqual(["e2e4", "e7e5"]));
  it("works as Black", () => expect(takeBack(game({ side: "b", moves: ["e2e4", "e7e5", "g1f3"] })).moves).toEqual(["e2e4"]));
  it("stops at the lesson's moves", () => {
    const g = game({ moves: [...ITALIAN, "f8c5"], given: 5 });
    expect(takeBack(g)).toBe(g);
    expect(takeBack({ ...g, moves: [...g.moves, "c2c3"] }).moves).toEqual(g.moves);
  });
});

describe("your moves", () => {
  it("leaves out the lesson's", () => {
    const g = game({ moves: [...ITALIAN, "f8c5", "c2c3", "g8f6"], given: 5 });
    expect(yourMoves(g)).toBe(1);
    expect(worthKeeping(g)).toBe(false);
  });
  it("counts from a position with Black to move", () =>
    expect(yourMoves(game({ start: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1", moves: ["e7e5", "g1f3", "b8c6"], side: "b" }))).toBe(2));
});

describe("toMeta", () => {
  it("saves a game the review can read, with your side", () => {
    const m = toMeta(game({ moves: ITALIAN, resigned: true, side: "b", from: { title: "Italian Game" }, undos: 2, hints: 1 }));
    expect(m).toMatchObject({ source: "matewise", white: "Bot 1200", black: "You", result: "1-0", you: "b", from: "Italian Game", help: "2 moves taken back, 1 hint" });
    expect(parseGame(m.pgn).moves.map((x) => x.lan)).toEqual(ITALIAN);
  });
  it("keeps a start position that isn't the usual one", () => {
    const start = "8/5k2/8/8/8/3K4/4P3/8 w - - 0 50";
    const p = parseGame(toMeta(game({ start, moves: ["e2e4", "f7e6"] })).pgn);
    expect(p.fens[0]).toBe(start);
    expect(p.moves).toHaveLength(2);
  });
  it("saves a Chess960 game as one", () => {
    const start = "bbrqnkr1/ppppp2p/5p1n/8/2P1P1pP/3N4/PPQP1PP1/BBR2KRN w GCgc - 0 6";
    const m = toMeta(game({ start, moves: ["f1c1", "f8g8"] }));
    expect(m.variant).toBe("chess960");
    expect(m.pgn).toContain('[Variant "Chess960"]');
    expect(parseGame(m.pgn).moves.map((x) => x.san)).toEqual(["O-O-O", "O-O"]);
  });
});

it("says what help you had", () => {
  expect(helpUsed({ undos: 0, hints: 0 })).toBeUndefined();
  expect(helpUsed({ undos: 1, hints: 0 })).toBe("1 move taken back");
});
it("puts the moves on a board", () => expect(boardOf(game({ moves: ITALIAN })).turn()).toBe("b"));
