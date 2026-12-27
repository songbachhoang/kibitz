import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import {
  fetchBetween,
  fetchChesscom,
  fetchLichess,
  fetchLichessGame,
  findChesscomGame,
  findPlayer,
  ImportError,
  parseChesscomMonth,
  parseLichessNdjson,
  resetRateLimits,
  resultFor,
  userSide,
  type ChesscomGame,
  type Fetch,
} from "./importers";
import { is960 } from "./chess960";
import { metaFromPgn, parseGame } from "./pgn";
import archives from "./__fixtures__/chesscom-archives.json";
import chess960 from "./__fixtures__/chess960-games.json";
import month from "./__fixtures__/chesscom-month.json";

// Responses recorded from the public APIs on 2026-12-08 (Hikaru on Chess.com, DrNykterstein on
// Lichess), trimmed. No test makes a live call.
const lichessText = readFileSync(new URL("./__fixtures__/lichess-games.ndjson", import.meta.url), "utf8");

type Route = { status?: number; body: unknown };
function fakeFetch(routes: Record<string, Route>) {
  const calls: string[] = [];
  const f: Fetch = async (url) => {
    calls.push(url);
    const key = Object.keys(routes).find((k) => url.startsWith(k));
    const r = key ? routes[key] : { status: 404, body: "" };
    const status = r.status ?? 200;
    return {
      ok: status < 400,
      status,
      json: async () => r.body,
      text: async () => (typeof r.body === "string" ? r.body : JSON.stringify(r.body)),
    };
  };
  return { f, calls };
}

beforeEach(resetRateLimits);

describe("Chess.com", () => {
  const games = parseChesscomMonth(month as never);

  it("keeps chess and Chess960, newest first", () => {
    expect(games.map((g) => g.id)).toEqual([
      "chesscom-live-189003544392",
      "chesscom-live-188957302926",
      "chesscom-live-188956866696",
      "chesscom-live-9188463846084",
    ]);
    expect(games.map((g) => g.variant)).toEqual([undefined, undefined, undefined, "chess960"]);
    expect(games.every((g) => g.endTime > 1.7e12)).toBe(true);
  });

  it("names the opening without the moves after it", () => {
    const opening = (eco: string) => parseChesscomMonth({ games: [{ ...(month as never as { games: ChesscomGame[] }).games[0], rules: "chess", eco: `https://www.chess.com/openings/${eco}` }] })[0].opening;
    expect(opening("Pirc-Defense-Main-Line...5.f3-O-O-6.Qd2-e5")).toBe("Pirc Defense Main Line");
    expect(opening("Italian-Game-3...Bc5-4.O-O")).toBe("Italian Game");
  });

  it("reads players, ratings, result and opening", () => {
    const g = games[0];
    expect(g).toMatchObject({ white: "Hikaru", black: "Kacparov", result: "1-0", timeClass: "blitz", source: "chesscom" });
    expect(g.whiteElo).toBeGreaterThan(3000);
    expect(g.opening).toBe("Nimzowitsch Larsen Attack Classical Variation");
    expect(games[2]).toMatchObject({ white: "ArtemyKhan", black: "Hikaru", result: "0-1" }); // White lost on time
  });

  it("gives PGN that parses", () => {
    for (const g of games) expect(parseGame(g.pgn).moves.length).toBeGreaterThan(10);
  });

  it("fetches the newest month and stops once it has enough", async () => {
    const { f, calls } = fakeFetch({
      "https://api.chess.com/pub/player/hikaru/games/archives": { body: archives },
      "https://api.chess.com/pub/player/hikaru/games/2026/12": { body: month },
    });
    const got = await fetchChesscom("Hikaru", { fetch: f, max: 2 });
    expect(got).toHaveLength(2);
    expect(calls).toEqual([
      "https://api.chess.com/pub/player/hikaru/games/archives",
      "https://api.chess.com/pub/player/hikaru/games/2026/12",
    ]);
  });

  it("only returns games after `since`, without walking back to older months", async () => {
    const { f, calls } = fakeFetch({
      "https://api.chess.com/pub/player/hikaru/games/archives": { body: archives },
      "https://api.chess.com/pub/player/hikaru/games/2026/12": { body: month },
    });
    const since = games[1].endTime;
    const got = await fetchChesscom("hikaru", { fetch: f, since });
    expect(got.map((g) => g.id)).toEqual([games[0].id]);
    expect(calls).toHaveLength(2);
  });

  it("fetches a whole stretch, over every month it touches, and nothing outside it", async () => {
    const base = "https://api.chess.com/pub/player/hikaru/games";
    const { f, calls } = fakeFetch({ [`${base}/2026/12`]: { body: month } });
    const [newest, , , oldest] = games;
    const got = await fetchBetween("chesscom", "Hikaru", Date.UTC(2026, 10, 30, 23), newest.endTime, { fetch: f });
    expect(calls).toEqual([`${base}/2026/11`, `${base}/2026/12`]);
    expect(got.map((g) => g.id)).not.toContain(newest.id);
    expect(got.at(-1)?.id).toBe(oldest.id);
  });

  it("gives no half a month when one part can't be fetched", async () => {
    const { f } = fakeFetch({ "https://api.chess.com/pub/player/hikaru/games/2026/11": { status: 500, body: "" }, "https://api.chess.com/pub/player/hikaru/games/2026/12": { body: month } });
    await expect(fetchBetween("chesscom", "hikaru", Date.UTC(2026, 10, 1), Date.UTC(2027, 0, 1), { fetch: f })).rejects.toThrow("Chess.com answered 500");
  });

  it("says when the player doesn't exist", async () => {
    const { f } = fakeFetch({});
    await expect(fetchChesscom("nobody_here", { fetch: f })).rejects.toThrow('No Chess.com player called "nobody_here".');
  });

  it("rejects something that isn't a username before calling out", async () => {
    const { f, calls } = fakeFetch({});
    await expect(fetchChesscom("a b/c", { fetch: f })).rejects.toBeInstanceOf(ImportError);
    expect(calls).toHaveLength(0);
  });
});

describe("Lichess", () => {
  const games = parseLichessNdjson(lichessText);

  it("reads every game in the export", () => {
    expect(games).toHaveLength(5);
    expect(games[0]).toMatchObject({
      id: "lichess-L07dBpjM",
      url: "https://lichess.org/L07dBpjM",
      white: "Budanov_Aleksandr",
      black: "DrNykterstein",
      result: "0-1",
      timeClass: "blitz",
      opening: "Polish Opening: King's Indian Variation",
    });
    for (const g of games) {
      expect(parseGame(g.pgn).moves.length).toBeGreaterThan(5);
      expect(metaFromPgn(g.pgn).id).toBe(g.id); // pasting it later finds the same game
    }
  });

  it("fetches a whole stretch in one request, without a limit", async () => {
    const { f, calls } = fakeFetch({ "https://lichess.org/api/games/user/x_y": { body: lichessText } });
    const to = games[0].endTime;
    const got = await fetchBetween("lichess", "x_y", to - 86_400_000 * 400, to, { fetch: f });
    expect(calls).toHaveLength(1);
    expect(calls[0]).toContain(`until=${to}`);
    expect(calls[0]).not.toContain("max=");
    expect(got.every((g) => g.endTime < to)).toBe(true);
  });

  it("skips other variants and games still being played", () => {
    const [line] = lichessText.split("\n");
    const variant = line.replace('"variant":"standard"', '"variant":"atomic"');
    const live = line.replace('"status":"resign"', '"status":"started"').replace('"winner":"black",', "");
    expect(parseLichessNdjson([variant, live].join("\n"))).toEqual([]);
  });

  it("fails cleanly on an answer cut off mid-line", () => {
    expect(() => parseLichessNdjson(lichessText.slice(0, 1500))).toThrow("cut off");
  });

  it("asks only for games after `since`", async () => {
    const { f, calls } = fakeFetch({ "https://lichess.org/api/games/user/DrNykterstein": { body: lichessText } });
    await fetchLichess("DrNykterstein", { fetch: f, since: 1795636000000, max: 10 });
    expect(calls[0]).toContain("since=1795636000001");
    expect(calls[0]).toContain("max=10");
  });

  it("pauses for a minute after a 429, without calling again", async () => {
    let t = 1_000_000;
    const { f, calls } = fakeFetch({ "https://lichess.org/api/games/user/": { status: 429, body: "" } });
    const opts = { fetch: f, now: () => t };
    await expect(fetchLichess("DrNykterstein", opts)).rejects.toMatchObject({ status: 429 });
    await expect(fetchLichess("DrNykterstein", opts)).rejects.toMatchObject({ status: 429 });
    expect(calls).toHaveLength(1);
    t += 61_000;
    await expect(fetchLichess("DrNykterstein", opts)).rejects.toMatchObject({ status: 429 });
    expect(calls).toHaveLength(2);
  });

  it("sends one request at a time", async () => {
    let inFlight = 0;
    let most = 0;
    const f: Fetch = async () => {
      most = Math.max(most, ++inFlight);
      await new Promise((r) => setTimeout(r, 5));
      inFlight--;
      return { ok: true, status: 200, json: async () => ({}), text: async () => lichessText };
    };
    await Promise.all([fetchLichess("a_b", { fetch: f }), fetchLichess("c_d", { fetch: f }), fetchLichess("e_f", { fetch: f })]);
    expect(most).toBe(1);
  });
});

describe("findPlayer", () => {
  // Trimmed from api.chess.com/pub/player/hikaru and lichess.org/api/user/drnykterstein (2026-12-08).
  const routes = {
    "https://api.chess.com/pub/player/hikaru": { body: { username: "hikaru", url: "https://www.chess.com/member/Hikaru" } },
    "https://lichess.org/api/user/drnykterstein": { body: { id: "drnykterstein", username: "DrNykterstein" } },
  };

  it("returns the name as the site spells it", async () => {
    const { f } = fakeFetch(routes);
    expect(await findPlayer("chesscom", "HIKARU", { fetch: f })).toBe("Hikaru");
    expect(await findPlayer("lichess", " drnykterstein ", { fetch: f })).toBe("DrNykterstein");
  });

  it("says when there's no such player", async () => {
    const { f } = fakeFetch(routes);
    await expect(findPlayer("lichess", "zzzz_no_such_user", { fetch: f })).rejects.toThrow('No Lichess player called "zzzz_no_such_user".');
  });

  it("refuses a closed account", async () => {
    const { f } = fakeFetch({ "https://lichess.org/api/user/gone": { body: { username: "gone", disabled: true } } });
    await expect(findPlayer("lichess", "gone", { fetch: f })).rejects.toThrow("closed");
  });
});

describe("one Lichess game from its link", () => {
  const first = JSON.parse(lichessText.split("\n")[0]);
  const get = (over: object) => fetchLichessGame("L07dBpjM", { fetch: fakeFetch({ "https://lichess.org/game/export/L07dBpjM": { body: { ...first, ...over } } }).f });

  it("reads a finished game", async () => {
    expect(await get({})).toMatchObject({ id: "lichess-L07dBpjM", source: "lichess" });
  });
  it("says when it can't be read", async () => {
    await expect(get({ status: "started" })).rejects.toThrow("still being played");
    await expect(get({ variant: "atomic" })).rejects.toThrow("another kind");
    await expect(get({ pgn: '[Event "x"]\n\n 0-1' })).rejects.toThrow("no moves");
    await expect(fetchLichessGame("nothere1", { fetch: fakeFetch({}).f })).rejects.toThrow("doesn't exist");
  });
});

describe("one Chess.com game from its link", () => {
  const PGN = "1. e4 e5 2. Nf3 *";
  const base = "https://api.chess.com/pub/player/anna/games";
  const game = (type: string, id: number, over = {}) => ({
    url: `https://www.chess.com/game/${type}/${id}`, pgn: PGN, end_time: 1, rules: "chess",
    white: { username: "anna", result: "win" }, black: { username: "ben", result: "resigned" }, ...over,
  });
  /** 60 months from January 2022. Month m has live games 1000m, 1000m+10 … 1000m+90 and one daily. */
  const site = (change: (months: ReturnType<typeof game>[][]) => void = () => undefined) => {
    const months = Array.from({ length: 60 }, (_, m) => [...Array.from({ length: 10 }, (_, k) => game("live", 1000 * (m + 1) + 10 * k)), game("daily", 500 + m)]);
    change(months);
    const url = (m: number) => `${base}/${2022 + Math.floor(m / 12)}/${String((m % 12) + 1).padStart(2, "0")}`;
    const routes = Object.fromEntries(months.map((games, m) => [url(m), { body: { games } as unknown }]));
    return fakeFetch({ [`${base}/archives`]: { body: { archives: months.map((_, m) => url(m)) } }, ...routes });
  };
  const find = (s: ReturnType<typeof site>, id: string | number, type: "live" | "daily" = "live") => findChesscomGame("Anna", { type, id: String(id) }, { fetch: s.f });

  it("finds any live game, in few requests", async () => {
    for (let m = 0; m < 60; m++) {
      const s = site();
      expect((await find(s, 1000 * (m + 1) + 50))?.id).toBe(`chesscom-live-${1000 * (m + 1) + 50}`);
      expect(s.calls.length).toBeLessThanOrEqual(11);
    }
  });

  it("still finds it with empty months, and when it's filed a month late", async () => {
    for (let m = 0; m < 60; m++) {
      const id = 1000 * (m + 1) + 95;
      const s = site((months) => {
        months.forEach((_, i) => i % 3 === 1 && i !== m && (months[i] = [game("daily", 7000 + i)]));
        months[Math.min(59, m + 1)].push(game("live", id));
      });
      expect((await find(s, id))?.id, `month ${m}`).toBe(`chesscom-live-${id}`);
    }
  });

  it("finds a daily game, also one that ended months after it started", async () => {
    for (const m of [0, 20, 51, 59]) expect((await find(site(), 500 + m, "daily"))?.id).toBe(`chesscom-daily-${500 + m}`);
    const late = site((months) => months.forEach((_, i) => (months[i] = [game("daily", 10 * i), ...(i === 25 ? [game("daily", 205)] : [])])));
    expect((await find(late, 205, "daily"))?.id).toBe("chesscom-daily-205");
  });

  it("goes past a month that's listed but gone", async () => {
    const s = site();
    const gone: Fetch = async (url, init) => (/\/2024\/0[5-8]$/.test(url) ? { ok: false, status: 404, json: async () => ({}), text: async () => "" } : s.f(url, init));
    expect((await findChesscomGame("anna", { type: "live", id: "3050" }, { fetch: gone }))?.id).toBe("chesscom-live-3050");
  });

  it("goes straight to the month a uuid was made in", async () => {
    // Made on 1 December 2026 by its own clock.
    const uuid = "804c837c-ed98-11f1-961a-f1d1c101000b";
    const s = site((months) => months[59].push(game("live", 77, { uuid })));
    expect((await find(s, uuid))?.id).toBe("chesscom-live-77");
    expect(s.calls).toHaveLength(2);
  });

  it("says so when the player has no such game, or it isn't one we read", async () => {
    expect(await find(site(), 30_055)).toBeUndefined();
    expect(await find(site(), 551)).toBeUndefined(); // a daily game's number in a link to a live one
    await expect(find(site((m) => m[59].push(game("live", 60_095, { rules: "crazyhouse" }))), 60_095)).rejects.toThrow("another kind");
    await expect(findChesscomGame("nobody", { type: "live", id: "1" }, { fetch: site().f })).rejects.toThrow('No Chess.com player called "nobody".');
  });

  it("copes with a player who has no games", async () => {
    const { f } = fakeFetch({ [`${base}/archives`]: { body: { archives: [] } } });
    expect(await findChesscomGame("anna", { type: "live", id: "5" }, { fetch: f })).toBeUndefined();
  });
});

describe("which side you played", () => {
  const cc = parseChesscomMonth(month as never);
  const li = parseLichessNdjson(lichessText);

  it("matches the username for that site, ignoring case", () => {
    expect(userSide(cc[0], { chesscom: "hikaru" })).toBe("w");
    expect(userSide(cc[2], { chesscom: "HIKARU" })).toBe("b");
    expect(userSide(li[0], { lichess: "drnykterstein" })).toBe("b");
    expect(userSide(li[1], { lichess: "DrNykterstein" })).toBe("w");
  });

  it("doesn't use one site's name for the other site's games", () => {
    expect(userSide(cc[0], { lichess: "Hikaru" })).toBeUndefined();
    expect(userSide(li[0], { chesscom: "DrNykterstein" })).toBeUndefined();
  });

  it("uses either name for a pasted PGN", () => {
    expect(userSide({ white: "Hikaru", black: "x", source: "pgn" }, { lichess: "hikaru" })).toBe("w");
  });

  it("gives the result from your side", () => {
    expect(resultFor("1-0", "w")).toBe("win");
    expect(resultFor("1-0", "b")).toBe("loss");
    expect(resultFor("1/2-1/2", "b")).toBe("draw");
    expect(resultFor("*", "w")).toBeUndefined();
  });
});

describe("Chess960 games", () => {
  it("leaves out a game nobody moved in", () => {
    const [g] = chess960.chesscom.games;
    const empty = { ...g, pgn: `${g.pgn.split("\n\n")[0]}\n\n0-1` };
    expect(parseChesscomMonth({ games: [empty] } as never)).toEqual([]);
    const later = { ...empty, pgn: `${g.pgn.split("\n\n")[0]}\n\n12. e4 e5 0-1` }; // from a position set up at move 12
    expect(parseChesscomMonth({ games: [later] } as never)).toHaveLength(1);
  });

  // Recorded on 2026-12-23 (FormerProdigy on Chess.com, Trojanhorse2500 on Lichess).
  it("come in from Chess.com, castling included, to the position it says they ended in", () => {
    const [g] = parseChesscomMonth(chess960.chesscom as never);
    expect(g).toMatchObject({ variant: "chess960", white: "gm3t", result: "1/2-1/2" });
    expect(g.opening).toBeUndefined();
    const { moves, fens } = parseGame(g.pgn);
    expect(moves.filter((m) => m.san.startsWith("O-O"))).toHaveLength(2);
    expect(fens.at(-1)).toBe(chess960.chesscom.games[0].fen);
  });

  it("come in from Lichess, every move of them", () => {
    const games = parseLichessNdjson(chess960.lichess.map((g) => JSON.stringify(g)).join("\n"));
    expect(games).toHaveLength(3);
    for (const [i, g] of games.entries()) {
      expect(g).toMatchObject({ variant: "chess960" });
      const { moves, fens } = parseGame(g.pgn);
      expect(moves.map((m) => m.san)).toEqual(chess960.lichess[i].moves.split(" "));
      expect(is960(fens[0])).toBe(true);
      expect(metaFromPgn(g.pgn)).toMatchObject({ id: g.id, variant: "chess960" });
    }
  });
});
