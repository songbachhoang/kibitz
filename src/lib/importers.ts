// Username import from the public Chess.com and Lichess APIs, shared by the web demo's API route and
// the phone (which calls the sites directly: no server of ours). Only the username goes out, in the
// request URL. Parsing is split from fetching so tests run on recorded responses.
import type { GameMeta, Side } from "./types";

export type Site = "chesscom" | "lichess";
export type Usernames = Partial<Record<Site, string>>;

export const USERNAME = /^[A-Za-z0-9_-]{2,30}$/;
export const MAX_GAMES = 25;
const UA = "Matewise/0.1 (chess training app)";
export const SITE_NAME: Record<Site, string> = { chesscom: "Chess.com", lichess: "Lichess" };

/** An import failure with a message fit to show the player, and an HTTP-like status. */
export class ImportError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export type Fetch = (url: string, init?: { headers?: Record<string, string> }) => Promise<{
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
  text(): Promise<string>;
}>;

export type FetchOptions = {
  fetch?: Fetch;
  /** At most this many games, newest first. */
  max?: number;
  /** Only games that ended after this time (ms), for the new-games check. */
  since?: number;
  /** Clock for the rate-limit pause; tests pass their own. */
  now?: () => number;
};

// ---- Rate limits -------------------------------------------------------------------------------
// Lichess: one request at a time, and wait a full minute after a 429. Chess.com: requests in series
// are fine, parallel ones may get 429s. So each site gets a queue, and a 429 pauses it for a minute.

const PAUSE_MS = 60_000;
const queues: Record<Site, Promise<unknown>> = { chesscom: Promise.resolve(), lichess: Promise.resolve() };
const pausedUntil: Record<Site, number> = { chesscom: 0, lichess: 0 };

/** Runs requests to one site one at a time. */
function inQueue<T>(site: Site, task: () => Promise<T>): Promise<T> {
  const run = queues[site].then(task, task);
  queues[site] = run.catch(() => undefined);
  return run;
}

async function get(site: Site, url: string, accept: string, opts: FetchOptions) {
  const now = opts.now ?? Date.now;
  const f = opts.fetch ?? (globalThis.fetch as unknown as Fetch);
  return inQueue(site, async () => {
    if (now() < pausedUntil[site]) throw slowDown(site);
    const res = await f(url, { headers: { Accept: accept, "User-Agent": UA } });
    if (res.status === 429) {
      pausedUntil[site] = now() + PAUSE_MS;
      throw slowDown(site);
    }
    return res;
  });
}

const slowDown = (site: Site) => new ImportError(429, `${SITE_NAME[site]} asked us to slow down. Try again in a minute.`);

/** For tests: forget any pause. */
export function resetRateLimits() {
  pausedUntil.chesscom = 0;
  pausedUntil.lichess = 0;
}

const OTHER_KIND = "Matewise reads ordinary chess and Chess960. That game is another kind, or has no moves.";

/** Lost on time or left before the first move: nothing to look at. */
const hasMoves = (pgn: string) => /(^|\n)\s*\d+\.\s*[^\s]/.test(pgn);

// ---- Chess.com ---------------------------------------------------------------------------------

type ChesscomPlayer = { username: string; rating?: number; result: string };
export type ChesscomGame = {
  url: string;
  uuid?: string;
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
  return slug.replace(/-with-.*$/, "").replace(/[-.]+\d.*$/, "").replace(/-/g, " ");
}

/** One month's archive (oldest first, as served) → its games of chess and Chess960, newest first. */
export function parseChesscomMonth(month: { games?: ChesscomGame[] }): GameMeta[] {
  return (month.games ?? [])
    .filter((g) => g.pgn && hasMoves(g.pgn) && ["chess", "chess960"].includes(g.rules ?? "chess"))
    .reverse()
    .map((g) => ({
      id: chesscomId(g.url),
      source: "chesscom" as const,
      url: g.url,
      pgn: g.pgn!,
      white: g.white.username,
      black: g.black.username,
      whiteElo: g.white.rating,
      blackElo: g.black.rating,
      result: chesscomResult(g),
      endTime: g.end_time * 1000,
      timeClass: g.time_class,
      ...(g.rules === "chess960" ? { variant: "chess960" as const } : { opening: openingFromEcoUrl(g.eco) }),
    }));
}

export async function fetchChesscom(username: string, opts: FetchOptions = {}): Promise<GameMeta[]> {
  checkUsername(username);
  const max = opts.max ?? MAX_GAMES;
  const since = opts.since ?? 0;
  const base = `https://api.chess.com/pub/player/${username.toLowerCase()}`;
  const res = await get("chesscom", `${base}/games/archives`, "application/json", opts);
  if (res.status === 404) throw new ImportError(404, `No Chess.com player called "${username}".`);
  if (!res.ok) throw new ImportError(502, `Chess.com answered ${res.status}. Try again in a minute.`);
  const { archives = [] } = (await res.json()) as { archives?: string[] };
  const games: GameMeta[] = [];
  // Newest month first; stop once there are enough games or the month starts before `since`.
  for (const url of [...archives].reverse()) {
    const r = await get("chesscom", url, "application/json", opts);
    if (!r.ok) break;
    const month = parseChesscomMonth((await r.json()) as { games?: ChesscomGame[] });
    games.push(...month.filter((g) => g.endTime > since));
    if (games.length >= max || month.some((g) => g.endTime <= since)) break;
    if (since && monthStart(url) <= since) break;
  }
  return games.slice(0, max);
}

/** Which game a Chess.com link is about: its number, or the uuid its PGN gives. */
export type ChesscomRef = { type: "live" | "daily"; id: string };

/** A daily game is filed under the month it ended in, which can be this many after it got its number. */
const DAILY_MONTHS = 6;

/** When a uuid (version 1) was made, in ms: the start of its game. */
function uuidTime(id: string) {
  const u = /^([0-9a-f]{8})-([0-9a-f]{4})-1([0-9a-f]{3})-/i.exec(id);
  return u ? Number((BigInt(`0x${u[3]}${u[2]}${u[1]}`) - BigInt("0x01b21dd213814000")) / BigInt(10_000)) : undefined;
}

/**
 * One game among a player's, from its link. Chess.com has no address for a single game, only a player's
 * months. Game numbers rise with time, near enough: the search halves the months, then looks at the ones
 * next to where it lands. Undefined when the player has no such game.
 */
export async function findChesscomGame(username: string, ref: ChesscomRef, opts: FetchOptions = {}): Promise<GameMeta | undefined> {
  checkUsername(username);
  const failed = (status: number) => new ImportError(502, `Chess.com answered ${status}. Try again in a minute.`);
  const res = await get("chesscom", `https://api.chess.com/pub/player/${username.toLowerCase()}/games/archives`, "application/json", opts);
  if (res.status === 404) throw new ImportError(404, `No Chess.com player called "${username}".`);
  if (!res.ok) throw failed(res.status);
  const { archives = [] } = (await res.json()) as { archives?: string[] };

  const number = /^\d+$/.test(ref.id) ? Number(ref.id) : undefined;
  const numberOf = (g: ChesscomGame) => Number(g.url.split("/").pop());
  const months = new Map<number, ChesscomGame[]>();
  let found: ChesscomGame | undefined;
  /** Fetches a month once; true when the game is in it. */
  const look = async (i: number) => {
    if (found || i < 0 || i >= archives.length) return !!found;
    if (!months.has(i)) {
      const r = await get("chesscom", archives[i], "application/json", opts);
      if (!r.ok && r.status !== 404) throw failed(r.status); // some very old months are listed but gone
      months.set(i, r.ok ? (((await r.json()) as { games?: ChesscomGame[] }).games ?? []) : []);
    }
    found = months.get(i)!.find((g) => (number === undefined ? g.uuid?.toLowerCase() === ref.id.toLowerCase() : chesscomId(g.url) === `chesscom-${ref.type}-${number}`));
    return !!found;
  };
  /** The number in the middle of a month's games of this type: a few stray ones don't move it. */
  const middle = (i: number) => {
    const all = (months.get(i) ?? []).filter((g) => g.url.includes(`/${ref.type}/`)).map(numberOf).sort((a, b) => a - b);
    return all.length ? all[all.length >> 1] : undefined;
  };

  const last = archives.length - 1;
  const started = number === undefined ? uuidTime(ref.id) : undefined;
  if (started !== undefined) {
    const from = archives.findIndex((u) => nextMonth(u) > started);
    const until = ref.type === "live" ? from + 1 : last;
    for (let i = from; from >= 0 && i <= until && !(await look(i)); i++);
  } else if (number !== undefined && !(await look(last))) {
    // The last month whose middle number isn't past this one, or one next to it.
    let lo = 0;
    let hi = last;
    while (lo < hi && !found) {
      const half = (lo + hi + 1) >> 1;
      const order = Array.from({ length: hi - lo }, (_, k) => lo + 1 + k).sort((a, b) => Math.abs(a - half) - Math.abs(b - half));
      let at: number | undefined;
      // A month without games of this type says nothing: go by the nearest one that does.
      for (const i of order) {
        if ((await look(i)) || middle(i) !== undefined) {
          at = i;
          break;
        }
      }
      if (at === undefined || found) break;
      if (middle(at)! <= number) lo = at;
      else hi = at - 1;
    }
    const after = ref.type === "daily" ? DAILY_MONTHS : 2;
    for (const i of [lo, lo + 1, lo - 1, ...Array.from({ length: after - 1 }, (_, k) => lo + 2 + k)]) if (await look(i)) break;
  }
  if (!found) return undefined;
  const [game] = parseChesscomMonth({ games: [found] });
  if (!game) throw new ImportError(422, OTHER_KIND);
  return game;
}

/** ".../games/2026/12" → 1 Jan 2027 (UTC): when the month is over. */
function nextMonth(url: string) {
  const [y, m] = url.split("/").slice(-2).map(Number);
  return Date.UTC(y, m, 1);
}

/** ".../games/2026/12" → 1 Dec 2026 (UTC), so the new-games check never walks back past `since`. */
function monthStart(url: string) {
  const [y, m] = url.split("/").slice(-2).map(Number);
  return Number.isFinite(y) && Number.isFinite(m) ? Date.UTC(y, m - 1, 1) : 0;
}

// ---- Lichess -----------------------------------------------------------------------------------

export type LichessGame = {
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

export function lichessMeta(g: LichessGame): GameMeta {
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
    ...(g.variant === "chess960" ? { variant: "chess960" as const } : { opening: g.opening?.name }),
  };
}

/** The user-games export (one JSON game per line) → its games of chess and Chess960, newest first as served. */
export function parseLichessNdjson(text: string): GameMeta[] {
  return text
    .split("\n")
    .filter((l) => l.trim())
    .flatMap((l) => {
      try {
        return [JSON.parse(l) as LichessGame];
      } catch {
        // Cut off when the connection dropped. Fail the whole batch: saving the rest would move the
        // "newest game" mark past the lost one, and the next check would never ask for it again.
        throw new ImportError(502, "Lichess's answer was cut off. Try again in a minute.");
      }
    })
    .filter((g) => ["standard", "chess960"].includes(g.variant ?? "standard") && g.pgn && hasMoves(g.pgn) && g.status !== "started")
    .map(lichessMeta);
}

export async function fetchLichess(username: string, opts: FetchOptions = {}): Promise<GameMeta[]> {
  checkUsername(username);
  const max = opts.max ?? MAX_GAMES;
  const since = opts.since ? `&since=${opts.since + 1}` : "";
  const url = `https://lichess.org/api/games/user/${username}?max=${max}${since}&pgnInJson=true&opening=true&perfType=bullet,blitz,rapid,classical,correspondence,chess960`;
  const res = await get("lichess", url, "application/x-ndjson", opts);
  if (res.status === 404) throw new ImportError(404, `No Lichess player called "${username}".`);
  if (!res.ok) throw new ImportError(502, `Lichess answered ${res.status}. Try again in a minute.`);
  return parseLichessNdjson(await res.text());
}

/**
 * Every game that ended from `from` up to `to` (ms), however many there were: for the monthly report.
 * Throws when any part of it can't be fetched, as half a month would give wrong numbers.
 */
export async function fetchBetween(site: Site, username: string, from: number, to: number, opts: FetchOptions = {}): Promise<GameMeta[]> {
  checkUsername(username);
  const within = (g: GameMeta) => g.endTime >= from && g.endTime < to;
  const failed = (status: number) => new ImportError(502, `${SITE_NAME[site]} answered ${status}. Try again in a minute.`);
  if (site === "lichess") {
    // Asked by when a game started; one from just before midnight on the 1st can end after it.
    const url = `https://lichess.org/api/games/user/${username}?since=${from - 86_400_000}&until=${to}&pgnInJson=true&opening=true&perfType=bullet,blitz,rapid,classical,correspondence,chess960`;
    const res = await get(site, url, "application/x-ndjson", opts);
    if (!res.ok) throw failed(res.status);
    return parseLichessNdjson(await res.text()).filter(within);
  }
  const games: GameMeta[] = [];
  // Archives go by the month in UTC, so a month where you live can reach into the next one or the one before.
  const first = new Date(from);
  for (let m = 0; ; m++) {
    const start = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + m, 1));
    if (start.getTime() >= to) break;
    const month = `${start.getUTCFullYear()}/${String(start.getUTCMonth() + 1).padStart(2, "0")}`;
    const res = await get(site, `https://api.chess.com/pub/player/${username.toLowerCase()}/games/${month}`, "application/json", opts);
    if (res.status === 404) continue; // no games that month
    if (!res.ok) throw failed(res.status);
    games.push(...parseChesscomMonth((await res.json()) as { games?: ChesscomGame[] }).filter(within));
  }
  return games;
}

export async function fetchLichessGame(id: string, opts: FetchOptions = {}): Promise<GameMeta> {
  const res = await get("lichess", `https://lichess.org/game/export/${id}?pgnInJson=true&opening=true`, "application/json", opts);
  if (res.status === 404) throw new ImportError(404, "That Lichess game doesn't exist.");
  if (!res.ok) throw new ImportError(502, `Lichess answered ${res.status}. Try again in a minute.`);
  const game = (await res.json()) as LichessGame;
  if (["created", "started"].includes(game.status ?? "")) throw new ImportError(422, "That game is still being played. Share it again when it’s over.");
  if (!["standard", "chess960", "fromPosition"].includes(game.variant ?? "standard") || !hasMoves(game.pgn)) throw new ImportError(422, OTHER_KIND);
  return lichessMeta(game);
}

/**
 * Checks that the player exists and returns the name as the site spells it ("hikaru" → "Hikaru"),
 * so a typo is caught when it's typed rather than at the first import.
 */
export async function findPlayer(site: Site, username: string, opts: FetchOptions = {}): Promise<string> {
  const name = username.trim();
  checkUsername(name);
  const url = site === "chesscom" ? `https://api.chess.com/pub/player/${name.toLowerCase()}` : `https://lichess.org/api/user/${name}`;
  const res = await get(site, url, "application/json", opts);
  if (res.status === 404) throw new ImportError(404, `No ${SITE_NAME[site]} player called "${name}".`);
  if (!res.ok) throw new ImportError(502, `${SITE_NAME[site]} answered ${res.status}. Try again in a minute.`);
  const body = (await res.json()) as { username?: string; url?: string; disabled?: boolean; closed?: boolean };
  if (body.disabled || body.closed) throw new ImportError(404, `The ${SITE_NAME[site]} account "${name}" is closed.`);
  // Chess.com's username field is lower case; its profile URL keeps the player's own spelling.
  const spelled = site === "chesscom" ? body.url?.split("/").pop() : body.username;
  return spelled && spelled.toLowerCase() === name.toLowerCase() ? spelled : name;
}

export function fetchGames(site: Site, username: string, opts: FetchOptions = {}) {
  return site === "chesscom" ? fetchChesscom(username, opts) : fetchLichess(username, opts);
}

function checkUsername(username: string) {
  if (!USERNAME.test(username)) throw new ImportError(400, "That doesn't look like a username.");
}

// ---- Which side you played ---------------------------------------------------------------------

/** Your side in a game, from the username saved for the site it came from (any site for a PGN). */
export function userSide(g: Pick<GameMeta, "white" | "black" | "source">, names: Usernames): Side | undefined {
  if (g.source === "matewise") return undefined; // played in the app: the game itself says (GameMeta.you)
  const candidates = (g.source === "chesscom" || g.source === "lichess" ? [names[g.source]] : [names.chesscom, names.lichess])
    .filter((n): n is string => !!n)
    .map((n) => n.toLowerCase());
  if (candidates.includes(g.white.toLowerCase())) return "w";
  if (candidates.includes(g.black.toLowerCase())) return "b";
  return undefined;
}

/** "win" | "loss" | "draw" for the player on `side`, undefined for an unfinished game. */
export function resultFor(result: string, side: Side): "win" | "loss" | "draw" | undefined {
  if (result === "1/2-1/2") return "draw";
  if (result !== "1-0" && result !== "0-1") return undefined;
  return (result === "1-0") === (side === "w") ? "win" : "loss";
}
