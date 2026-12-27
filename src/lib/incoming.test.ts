import { describe, expect, it } from "vitest";
import month from "./__fixtures__/chesscom-month.json";
import { NOT_A_GAME, readIncoming } from "./incoming";
import { packGame } from "./share-link";
import { metaFromPgn } from "./pgn";

const PGN = '[Event "Live Chess"]\n[White "anna"]\n[Black "ben"]\n[Result "1-0"]\n\n1. e4 {[%clk 0:03:00]} 1... e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7# 1-0';
const uuid = "804c837c-ed98-11f1-961a-f1d1c101000b";

describe("what was shared", () => {
  it.each([
    ["https://www.chess.com/game/live/191512098205", "live", "191512098205", []],
    ["https://www.chess.com/live/game/191512098205", "live", "191512098205", []],
    ["https://www.chess.com/game/191512098205", "live", "191512098205", []],
    ["https://www.chess.com/analysis/game/live/191512098205/analysis?move=12", "live", "191512098205", []],
    ["https://www.chess.com/fr/game/daily/1077775058", "daily", "1077775058", []],
    [`https://www.chess.com/game/daily/${uuid}`, "daily", uuid, []],
    ["https://www.chess.com/game/live/191512098205?username=Anna_1", "live", "191512098205", ["Anna_1"]],
    ["Check out this #chess game: anna (1200) vs ben - https://www.chess.com/live/game/191512098205", "live", "191512098205", ["anna", "ben"]],
  ])("a Chess.com link: %s", (text, type, id, names) => {
    expect(readIncoming(text)).toEqual({ kind: "chesscom", ref: { type, id }, names });
  });

  it.each([
    ["https://lichess.org/q7ZvsdUF", "q7ZvsdUF", undefined],
    ["https://lichess.org/q7ZvsdUF/black", "q7ZvsdUF", "b"],
    ["https://lichess.org/q7ZvsdUF/black/", "q7ZvsdUF", "b"],
    ["https://lichess.org/q7ZvsdUF/", "q7ZvsdUF", undefined],
    ["https://lichess.org/game/q7ZvsdUF/black", "q7ZvsdUF", "b"], // what Safari shares: the page's official address
    ["https://lichess.org/q7ZvsdUF/white#24", "q7ZvsdUF", "w"],
    ["Look at this!\nhttps://lichess.org/q7ZvsdUFab12", "q7ZvsdUF", undefined],
    ["https://lichess.org/embed/game/q7ZvsdUF?theme=auto", "q7ZvsdUF", undefined],
  ])("a Lichess link: %s", (text, id, side) => {
    expect(readIncoming(text)).toEqual({ kind: "lichess", id, ...(side && { side }) });
  });

  it("a game's PGN, also with words before it and quotes a phone has curled", () => {
    for (const text of [PGN, `My best game!\n\n${PGN}`, PGN.replace(/"(.*?)"/g, "“$1”")]) {
      const got = readIncoming(text);
      expect(got).toMatchObject({ kind: "game", game: { white: "anna", black: "ben", result: "1-0" } });
    }
    expect(readIncoming("1. e4 e5 2. Nf3")).toMatchObject({ kind: "game", game: { white: "White" } });
  });

  it("a PGN as Chess.com writes it, links and clock times included", () => {
    const g = month.games.find((x) => x.rules === "chess")!;
    expect(readIncoming(g.pgn!)).toMatchObject({ kind: "game", game: { white: g.white.username, black: g.black.username } });
  });

  it("one of our own links", () => {
    const packed = packGame(metaFromPgn(PGN));
    expect(readIncoming(`https://www.livesoft.ca/matewise/g#${packed}`)).toEqual({ kind: "matewise", packed });
    expect(readIncoming(`matewise://g#${packed}`)).toEqual({ kind: "matewise", packed });
  });

  it("a position", () => {
    expect(readIncoming("Mate in 2? 6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1")).toEqual({ kind: "position", fen: "6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1" });
  });

  it.each([
    ["", NOT_A_GAME],
    ["Dinner at 7?", NOT_A_GAME],
    ["https://example.com/live/game/12", NOT_A_GAME],
    ["https://www.chess.com/news/view/some-story", "isn’t to a game"],
    ["https://lichess.org/training", "isn’t to a game"],
    ["https://lichess.org/study/AbCdEfGh/IjKlMnOp", "isn’t to a game"],
    ["https://www.chess.com/game/computer/123456", "PGN instead"],
    [`${PGN}\n\n${PGN}`, "several games"],
    ['[Event "x"]\n[White "a"]\n\n1. e4 e5 2. Ke8', "e8"],
  ])("says what's wrong with %j", (text, message) => {
    expect(() => readIncoming(text)).toThrow(message);
  });
});
