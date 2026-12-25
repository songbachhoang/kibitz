import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseChesscomMonth, parseLichessNdjson } from "./importers";
import { metaFromPgn, parseGame } from "./pgn";
import { packGame, unpackGame } from "./share-link";
import type { GameMeta } from "./types";

const read = (f: string) => readFileSync(new URL(`./__fixtures__/${f}`, import.meta.url), "utf8");
const games: GameMeta[] = [
  ...parseChesscomMonth(JSON.parse(read("chesscom-month.json"))),
  ...parseLichessNdjson(read("lichess-games.ndjson")),
  ...parseChesscomMonth(JSON.parse(read("chess960-games.json")).chesscom),
  ...Object.values(JSON.parse(read("reviews.json")) as Record<string, { pgn: string }>).map((g) => metaFromPgn(g.pgn)),
];
const lans = (g: GameMeta) => parseGame(g.pgn).moves.map((m) => m.lan);

describe("a game in a link", () => {
  it("has games of every kind to try", () => {
    expect(games.length).toBeGreaterThan(8);
    expect(games.some((g) => g.variant)).toBe(true);
  });

  it.each(games.map((g) => [`${g.white} vs ${g.black} ${g.id}`, g] as const))("comes back whole: %s", (_, g) => {
    const { game, ply, side, find } = unpackGame(`https://example.com/g#${packGame(g, { ply: 3, side: "b", find: true })}`);
    expect(lans(game)).toEqual(lans(g));
    expect(parseGame(game.pgn).fens[0]).toBe(parseGame(g.pgn).fens[0]);
    expect({ ply, side, find }).toEqual({ ply: 3, side: "b", find: true });
    expect(unpackGame(packGame(g))).toMatchObject({ ply: 0, side: undefined, find: false });
    for (const k of ["white", "black", "whiteElo", "blackElo", "result", "timeClass", "variant"] as const) expect(game[k]).toEqual(g[k]);
    // The other player opening it gets their own copy, not a second one.
    if (/^(lichess-|chesscom-(live|daily)-)/.test(g.id)) expect(game.id).toBe(g.id);
  });

  it("stays short enough for a message", () => {
    const longest = Math.max(...games.map((g) => packGame(g).length));
    expect(longest).toBeLessThan(400);
  });

  it("keeps names in any script, and nothing that breaks a PGN", () => {
    const g = metaFromPgn('[White "Nguyễn 🐎"]\n[Black "b"]\n[Result "1-0"]\n\n1. e4 e5 1-0');
    const back = unpackGame(packGame({ ...g, black: 'x"]\n[Link "https://evil' }));
    expect(back.game.white).toBe("Nguyễn 🐎");
    expect(back.game.black).toBe('x][Link https://evil');
    expect(back.game.url).toBeUndefined();
    expect(lans(back.game)).toEqual(["e2e4", "e7e5"]);
  });

  it("says so when the link was cut short or changed", () => {
    const text = packGame(games[0]);
    for (let n = 0; n < text.length; n++) expect(() => unpackGame(text.slice(0, n))).toThrow(/link is incomplete/);
    expect(() => unpackGame(`${text}.`)).toThrow(/link is incomplete/);
    expect(() => unpackGame(text.slice(0, 20) + (text[20] === "A" ? "B" : "A") + text.slice(21))).toThrow();
  });
});
