import type { NextRequest } from "next/server";
import type { GameMeta } from "@/lib/types";

const UA = "Kibitz/0.1 (chess training app)";
const USERNAME = /^[A-Za-z0-9_-]{2,30}$/;
const LICHESS_ID = /^[A-Za-z0-9]{8}$/;
const MAX_GAMES = 25;

type ChesscomPlayer = { username: string; rating?: number; result: string };
type ChesscomGame = {
  url: string;
  pgn?: string;
  end_time: number;
  time_class?: string;
  rules?: string;
  eco?: string;
  white: ChesscomPlayer;
  black: ChesscomPlayer;
};

function chesscomResult(g: ChesscomGame) {
  if (g.white.result === "win") return "1-0";
  if (g.black.result === "win") return "0-1";
  return "1/2-1/2";
}

/** Live and daily games have separate id sequences, so the type is part of the id. */
function chesscomId(url: string) {
  const [type, num] = url.split("/").slice(-2);
  return `chesscom-${type}-${num}`;
}

function openingFromEcoUrl(eco?: string) {
  if (!eco) return undefined;
  const slug = eco.split("/openings/")[1];
  if (!slug) return undefined;
  return slug.replace(/-with-.*$/, "").replace(/-\d.*$/, "").replace(/-/g, " ");
}

async function chesscom(username: string): Promise<GameMeta[]> {
  const base = `https://api.chess.com/pub/player/${username.toLowerCase()}`;
  const res = await fetch(`${base}/games/archives`, { headers: { "User-Agent": UA } });
  if (res.status === 404) throw new HttpError(404, `No Chess.com player called "${username}".`);
  if (!res.ok) throw new HttpError(502, `Chess.com answered ${res.status}. Try again in a minute.`);
  const { archives } = (await res.json()) as { archives: string[] };
  const games: ChesscomGame[] = [];
  for (const url of [...archives].reverse()) {
    const r = await fetch(url, { headers: { "User-Agent": UA } });
    if (!r.ok) break;
    const month = (await r.json()) as { games: ChesscomGame[] };
    games.push(...month.games.filter((g) => g.pgn && (g.rules ?? "chess") === "chess").reverse());
    if (games.length >= MAX_GAMES) break;
  }
  return games.slice(0, MAX_GAMES).map((g) => ({
    id: chesscomId(g.url),
    source: "chesscom",
    url: g.url,
    pgn: g.pgn!,
    white: g.white.username,
    black: g.black.username,
    whiteElo: g.white.rating,
    blackElo: g.black.rating,
    result: chesscomResult(g),
    endTime: g.end_time * 1000,
    timeClass: g.time_class,
    opening: openingFromEcoUrl(g.eco),
  }));
}

type LichessGame = {
  id: string;
  createdAt: number;
  lastMoveAt?: number;
  speed?: string;
  variant?: string;
  winner?: "white" | "black";
  status?: string;
  pgn: string;
  opening?: { name: string };
  players: {
    white: { user?: { name: string }; rating?: number; aiLevel?: number };
    black: { user?: { name: string }; rating?: number; aiLevel?: number };
  };
};

function lichessMeta(g: LichessGame): GameMeta {
  const name = (p: LichessGame["players"]["white"]) =>
    p.user?.name ?? (p.aiLevel ? `Stockfish level ${p.aiLevel}` : "Anonymous");
  return {
    id: `lichess-${g.id}`,
    source: "lichess",
    url: `https://lichess.org/${g.id}`,
    pgn: g.pgn,
    white: name(g.players.white),
    black: name(g.players.black),
    whiteElo: g.players.white.rating,
    blackElo: g.players.black.rating,
    result: g.winner === "white" ? "1-0" : g.winner === "black" ? "0-1" : g.status === "started" ? "*" : "1/2-1/2",
    endTime: g.lastMoveAt ?? g.createdAt,
    timeClass: g.speed,
    opening: g.opening?.name,
  };
}

async function lichess(username: string): Promise<GameMeta[]> {
  const url = `https://lichess.org/api/games/user/${username}?max=${MAX_GAMES}&pgnInJson=true&opening=true&perfType=bullet,blitz,rapid,classical,correspondence`;
  const res = await fetch(url, { headers: { Accept: "application/x-ndjson", "User-Agent": UA } });
  if (res.status === 404) throw new HttpError(404, `No Lichess player called "${username}".`);
  if (!res.ok) throw new HttpError(502, `Lichess answered ${res.status}. Try again in a minute.`);
  const text = await res.text();
  return text
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l) as LichessGame)
    .filter((g) => (g.variant ?? "standard") === "standard" && g.pgn)
    .map(lichessMeta);
}

async function lichessGame(id: string): Promise<GameMeta[]> {
  const res = await fetch(`https://lichess.org/game/export/${id}?pgnInJson=true&opening=true`, {
    headers: { Accept: "application/json", "User-Agent": UA },
  });
  if (res.status === 404) throw new HttpError(404, "That Lichess game doesn't exist.");
  if (!res.ok) throw new HttpError(502, `Lichess answered ${res.status}. Try again in a minute.`);
  return [lichessMeta((await res.json()) as LichessGame)];
}

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function GET(req: NextRequest, ctx: RouteContext<"/api/import/[source]">) {
  const { source } = await ctx.params;
  const q = req.nextUrl.searchParams;
  try {
    if (source === "chesscom" || source === "lichess") {
      const u = (q.get("u") ?? "").trim();
      if (!USERNAME.test(u)) throw new HttpError(400, "That doesn't look like a username.");
      const games = source === "chesscom" ? await chesscom(u) : await lichess(u);
      return Response.json({ games });
    }
    if (source === "lichess-game") {
      const id = (q.get("id") ?? "").trim().slice(0, 8);
      if (!LICHESS_ID.test(id)) throw new HttpError(400, "That doesn't look like a Lichess game link.");
      return Response.json({ games: await lichessGame(id) });
    }
    throw new HttpError(404, "Unknown import source.");
  } catch (e) {
    const status = e instanceof HttpError ? e.status : 500;
    const message = e instanceof HttpError ? e.message : "Import failed. Try again in a minute.";
    return Response.json({ error: message }, { status });
  }
}
