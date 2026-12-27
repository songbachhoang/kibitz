import { describe, expect, it } from "vitest";
import { metaFromPgn, pgnUuid, siteGameId } from "./pgn";
import { packGame, unpackGame } from "./share-link";

const uuid = "804c837c-ed98-11f1-961a-f1d1c101000b";
const pgn = (link: string, more = "") => `[White "anna"]\n[Black "ben"]\n[Result "1-0"]\n${more}[Link "${link}"]\n\n1. e4 e5 2. Nf3 1-0`;

describe("a pasted game's id", () => {
  it("is the site's own", () => {
    expect(metaFromPgn(pgn("https://www.chess.com/game/live/191512098205"))).toMatchObject({ id: "chesscom-live-191512098205", source: "chesscom" });
    expect(metaFromPgn(pgn("https://lichess.org/q7ZvsdUF"))).toMatchObject({ id: "lichess-q7ZvsdUF", source: "lichess" });
  });

  it("is the whole uuid in a PGN from Chess.com, not the digits it starts with", () => {
    const g = metaFromPgn(pgn(`https://www.chess.com/game/daily/${uuid}`));
    expect(g).toMatchObject({ id: `chesscom-daily-${uuid}`, source: "chesscom" });
    expect(pgnUuid(g.pgn)).toBe(uuid);
    expect(pgnUuid(pgn("https://www.chess.com/game/live/191512098205"))).toBeUndefined();
    // Matched with the import since: the address has the number.
    expect(siteGameId({ ...g, url: "https://www.chess.com/game/daily/1077775058" })).toBe("chesscom-daily-1077775058");
    // A shared link has no room for a uuid: the game still travels whole.
    expect(unpackGame(packGame(g)).game).toMatchObject({ source: "pgn", white: "anna", result: "1-0" });
  });

  it("goes with no site for a game against a bot", () => {
    expect(metaFromPgn(pgn("https://www.chess.com/game/computer/12345")).source).toBe("pgn");
  });

  it("comes with the time the game was played, when the PGN says it", () => {
    expect(metaFromPgn(pgn("", '[UTCDate "2026.12.05"]\n[UTCTime "22:25:51"]\n')).endTime).toBe(Date.UTC(2026, 11, 5, 22, 25, 51));
    expect(metaFromPgn(pgn("", '[Date "2026.12.05"]\n')).endTime).toBe(Date.UTC(2026, 11, 5));
  });

  it("has names for unknown players", () => {
    expect(metaFromPgn('[White "?"]\n[Black "?"]\n\n1. e4 *')).toMatchObject({ white: "White", black: "Black" });
  });
});
