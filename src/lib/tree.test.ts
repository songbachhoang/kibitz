import { Chess } from "chess.js";
import { describe, expect, it } from "vitest";
import { startFen } from "./chess960";
import { START_FEN } from "./openings";
import { metaFromPgn, parseGame } from "./pgn";
import {
  boardOfGame, emptyBoard, fenAt, fromPgn, joinLines, lineEnd, mainLine, makeMain, movesTo, newTree, nobodys, onMainLine, openingAt, playMove, readFen, readPaste, removeMove, sameMainLine, tokens, toPgn, toSaved, type Path, type Tree,
} from "./tree";

const run = (moves: string[], tree: Tree = newTree(), path: Path = []) =>
  moves.reduce((s, u) => playMove(s.tree, s.path, u)!, { tree, path });
const text = (t: Tree) => tokens(t).map((x) => (x.kind === "move" ? x.label : x.kind === "open" ? "(" : ")")).join(" ");

describe("the move tree", () => {
  const italian = run(["e2e4", "e7e5", "g1f3", "b8c6", "f1c4", "f8c5", "c2c3", "g8f6"]);

  it("goes along a move it has, and adds another as a side line", () => {
    const back = italian.path.slice(0, -1);
    expect(playMove(italian.tree, back, "g8f6")).toEqual(italian);
    const side = run(["d8e7", "d2d4"], italian.tree, back);
    expect(onMainLine(side.path)).toBe(false);
    expect(text(side.tree)).toBe("1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 ( 4…Qe7 5.d4 )");
    expect(mainLine(side.tree).at(-1)?.san).toBe("Nf6");
    expect(fenAt(side.tree, side.path)).toContain(" b ");
  });

  it("refuses an illegal move", () => {
    expect(playMove(italian.tree, italian.path, "e4e5")).toBeUndefined();
  });

  it("can make a side line the main one, and take moves out", () => {
    const side = run(["d8e7", "d2d4"], italian.tree, italian.path.slice(0, -1));
    const main = makeMain(side.tree, side.path);
    expect(text(main.tree)).toBe("1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Qe7 ( 4…Nf6 ) 5.d4");
    expect(movesTo(main.tree, main.path).at(-1)?.san).toBe("d4");
    const cut = removeMove(main.tree, main.path.slice(0, 8));
    expect(text(cut.tree)).toBe("1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6");
    expect(cut.path).toHaveLength(7);
  });

  it("names the opening on the board", () => {
    expect(openingAt(italian.tree, italian.path)).toMatch(/^Italian Game/);
  });
});

describe("PGN with side lines", () => {
  const PGN = `[White "A"]\n[Black "B (C)"]\n[Result "1-0"]\n\n1. e4 {[%clk 0:03:00]} e5 (1... c5 2. Nf3 (2. c3 d5) 2... d6) 2. Nf3 $1 Nc6! 3.Bb5 a6 4. 0-0 1-0`;

  it("reads them, and writes them back the same", () => {
    const { tree, headers } = fromPgn(PGN);
    expect(headers.Black).toBe("B (C)");
    expect(text(tree)).toBe("1.e4 e5 ( 1…c5 2.Nf3 ( 2.c3 d5 ) 2…d6 ) 2.Nf3 Nc6 3.Bb5 a6 4.O-O");
    const out = toPgn(tree, headers);
    expect(out).toContain("{[%clk 0:03:00]}");
    const again = fromPgn(out);
    expect(again.tree).toEqual(tree);
    expect(again.headers).toMatchObject(headers);
    // The review reads the main line of the same text.
    expect(parseGame(out).moves.map((m) => m.san)).toEqual(["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "O-O"]);
  });

  it("keeps a start position and its move numbers", () => {
    const start = "8/8/6p1/3k3p/P7/3K2PP/8/8 b - - 0 40";
    const { tree } = run(["d5c5", "d3c3"], newTree(start));
    const out = toPgn(tree);
    expect(out).toContain("40... Kc5 41. Kc3 *");
    expect(fromPgn(out).tree).toEqual(tree);
    expect(parseGame(out).fens[0]).toBe(start);
  });

  it("skips a side line it can't play, but not a main move", () => {
    expect(text(fromPgn("1. e4 (1. Qh5 e5 (1... c5) 2. d4) 1... e5 2. Nf3").tree)).toBe("1.e4 e5 2.Nf3");
    expect(() => fromPgn("1. e4 e5 2. Ke3")).toThrow("Ke3");
  });
});

describe("pasting", () => {
  it("takes a game, bare moves, or a position", () => {
    expect(mainLine(readPaste("1. d4 d5 2. c4").tree)).toHaveLength(3);
    expect(mainLine(readPaste("e4 e5 Nf3").tree)).toHaveLength(3);
    expect(readPaste("8/8/6p1/3k3p/P7/3K2PP/8/8").tree.start).toBe("8/8/6p1/3k3p/P7/3K2PP/8/8 w - - 0 1");
    expect(readPaste(START_FEN).tree).toEqual(newTree());
  });
  it("reads text a phone has prettied up", () => {
    const { tree, headers } = readPaste("[White “A”]\n[Black “B”]\n\n1. e4 e5 2. Nf3 d6 (2… Nc6 3. Bb5 a6) 3. d4 1–0");
    expect(headers.White).toBe("A");
    expect(text(tree)).toBe("1.e4 e5 2.Nf3 d6 ( 2…Nc6 3.Bb5 a6 ) 3.d4");
  });
  it("takes headers that share a line", () => {
    const { tree, headers } = readPaste('[White "A"] [Black "B"] 1. e4 {[%clk 0:01:00]} e5');
    expect(headers).toEqual({ White: "A", Black: "B" });
    expect(mainLine(tree)).toHaveLength(2);
  });
  it("says what's wrong with anything else", () => {
    expect(() => readPaste("https://www.chess.com/game/live/1")).toThrow("link");
    expect(() => readPaste("hello there")).toThrow("isn’t a move");
    expect(() => readPaste("")).toThrow("Paste");
    expect(() => readFen("8/8/8/3k4/8/8/8/8 w - - 0 1")).toThrow("can’t be set up");
    // Black's king could be taken: Stockfish stops on such a position.
    expect(() => readFen("3k4/8/8/8/8/8/8/3QK3 w - - 0 1")).toThrow("in check");
    expect(() => readFen("qqqqkqqq/pppppppp/8/q7/8/8/8/4K3 b - - 0 1")).toThrow("16 pieces");
  });
});

describe("saving a board", () => {
  const board = (moves: string[], from = emptyBoard()) => ({ ...from, ...run(moves, from.tree, from.path) });
  const now = Date.UTC(2026, 11, 23, 12);

  it("makes a game of its own, and keeps its id when saved again", () => {
    const b = board(["f2f3", "e7e5", "g2g4", "d8h4"]);
    const g = toSaved(b, now);
    expect(g).toMatchObject({ source: "matewise", white: "White", black: "Black", result: "0-1", from: "Both sides" });
    expect(g.you).toBeUndefined();
    const again = toSaved({ ...b, game: g, ...run(["d7d6"], b.tree, [0, 0, 0]) }, now + 1);
    expect(again.id).toBe(g.id);
    expect(sameMainLine(again.pgn, g.pgn)).toBe(true);
  });

  it("adds side lines to the game it came from, but never changes that game's moves", () => {
    const pgn = `[White "Me"]\n[Black "Them"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 Nc6 1-0`;
    const mine = { id: "chesscom-live-1", source: "chesscom" as const, pgn, white: "Me", black: "Them", result: "1-0", endTime: 5 };
    const at2 = boardOfGame(mine, 2, "b");
    expect(at2).toMatchObject({ path: [0, 0], flipped: true });
    const side = toSaved(board(["f1c4"], at2), now);
    expect(side).toMatchObject({ id: mine.id, result: "1-0", endTime: 5 });
    expect(side.pgn).toContain("(2. Bc4)");
    const longer = toSaved(board(["f1c4"], boardOfGame(mine, 4)), now);
    expect(longer).toMatchObject({ source: "matewise", from: "From Me vs Them", result: "*" });
    expect(longer.id).not.toBe(mine.id);
  });

  it("keeps a pasted game's players and id", () => {
    const { tree, headers } = readPaste(`[Site "https://lichess.org/abcdefgh"]\n[White "A"]\n[Black "B"]\n[Result "0-1"]\n\n1. e4 e5 0-1`);
    expect(toSaved({ ...emptyBoard(), tree, headers, path: lineEnd(tree, []) }, now)).toMatchObject({ id: "lichess-abcdefgh", white: "A", result: "0-1" });
  });

  it("keeps a Chess960 game one, side lines and castling included", () => {
    const start = startFen(500);
    let b = emptyBoard(start);
    for (let i = 0; i < 24; i++) {
      const c = new Chess(fenAt(b.tree, b.path));
      const ms = c.moves({ verbose: true });
      const m = ms.find((x) => /[kq]/.test(x.flags)) ?? ms[(i * 7) % ms.length];
      b = { ...b, ...playMove(b.tree, b.path, m.lan)! };
    }
    b = { ...b, ...playMove(b.tree, [], "a2a3")! };
    const g = toSaved(b, now);
    expect(g).toMatchObject({ variant: "chess960" });
    expect(g.opening).toBeUndefined();
    expect(g.pgn).toContain('[Variant "Chess960"]');
    expect(fromPgn(g.pgn).tree).toEqual(b.tree);
    expect(parseGame(g.pgn).fens[0]).toBe(start);
    expect(readPaste(g.pgn).tree).toEqual(b.tree);
  });

  it("reads a pasted Chess960 position, and leaves ordinary ones alone", () => {
    expect(readFen("rnnkqrbb/pppppppp/8/8/8/8/PPPPPPPP/RNNKQRBB w KQkq - 0 1")).toContain(" w FAfa ");
    expect(readFen(START_FEN)).toBe(START_FEN);
    // Rights left over after castling: nothing to castle with, so nothing changes.
    const over = "rnbq1rk1/pppp1ppp/8/8/8/8/PPPPPPPP/RNBQK2R w KQkq - 0 1";
    expect(readFen(over)).toBe(over);
  });
});

describe("two versions of one game", () => {
  it("joins side lines, and a line played further", () => {
    expect(joinLines("1. e4 e5 *", "1. e4 e5 *")).toBeUndefined();
    expect(joinLines("1. e4 (1. d4) 1... e5 *", "1. e4 e5 *")).toBeUndefined();
    const both = joinLines("1. e4 (1. d4) 1... e5 *", "1. e4 (1. c4) 1... e5 2. Nf3 *")!;
    const t = fromPgn(both).tree;
    expect(t.kids.map((m) => m.san)).toEqual(["e4", "d4", "c4"]);
    expect(mainLine(t).map((m) => m.san)).toEqual(["e4", "e5", "Nf3"]);
    expect(joinLines(both, "1. e4 (1. c4) 1... e5 2. Nf3 *")).toBeUndefined();
  });
});

describe("whose game it is", () => {
  const game = metaFromPgn('[White "maya_k"]\n[Black "tomh"]\n\n1. e4 e5 *');

  it("is nobody's when it came from a friend, unless you're a player in it", () => {
    expect(nobodys(game)).toBe(false); // pasted: you may say which side you were
    expect(nobodys({ ...game, shared: true })).toBe(true);
    expect(nobodys({ ...game, shared: true, side: "b" })).toBe(false);
  });
});
