import { Chess, type Move } from "chess.js";
import { isPgn960, pgn960 } from "./chess960";
import type { GameMeta } from "./types";

export type ParsedGame = {
  moves: Move[];
  fens: string[]; // length = moves + 1
  headers: Record<string, string>;
};

export function parseGame(pgn: string): ParsedGame {
  const chess = new Chess();
  chess.loadPgn(pgn960(pgn), { strict: false });
  const moves = chess.history({ verbose: true });
  const fens = moves.length ? [moves[0].before, ...moves.map((m) => m.after)] : [chess.fen()];
  return { moves, fens, headers: chess.getHeaders() };
}

/**
 * How many plies came before this position in its game, by its own move number. A game started from a
 * position in a lesson or puzzle counts its plies from there; its moves are numbered from this.
 */
export function pliesBefore(fen: string) {
  const [, turn, , , , n] = fen.split(" ");
  return (Math.max(1, Number(n) || 1) - 1) * 2 + (turn === "b" ? 1 : 0);
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

/** Lichess paths that look like 8-character game ids but aren't games. */
export const LICHESS_RESERVED = new Set(["analysis", "training", "practice", "tutorial", "streamer", "learning", "tournament"]);

/**
 * Same id the username import gives a game, so pasting an imported game doesn't make a second copy. The
 * link in Chess.com's PGN has the game's uuid instead of its number: `siteGameId` and `pgnUuid` tell that
 * the two are one game.
 */
function siteId(url?: string): Pick<GameMeta, "id" | "source"> | null {
  const cc = url && /chess\.com\/game\/(live|daily)\/(\d+|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})(?![\w-])/i.exec(url);
  if (cc) return { id: `chesscom-${cc[1]}-${cc[2].toLowerCase()}`, source: "chesscom" };
  const li = url && /lichess\.org\/(?:game\/)?([A-Za-z0-9]{8})(?:[A-Za-z0-9]{4})?(?:[/?#]|$)/.exec(url);
  if (li && !LICHESS_RESERVED.has(li[1].toLowerCase())) return { id: `lichess-${li[1]}`, source: "lichess" };
  return null;
}

/** A game's id at its site by its address: its own id, except for one that came as a PGN and has been matched since. */
export const siteGameId = (g: Pick<GameMeta, "id" | "url">) => siteId(g.url)?.id ?? g.id;

/** The uuid in the link of a PGN from Chess.com. */
export const pgnUuid = (pgn: string) => /\[Link "[^"]*\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})"\]/i.exec(pgn)?.[1].toLowerCase();

/** Builds GameMeta from pasted PGN. Throws with a readable message if it isn't a game. */
export function metaFromPgn(pgn: string): GameMeta {
  let parsed: ParsedGame;
  try {
    parsed = parseGame(pgn);
  } catch {
    throw new Error("That PGN couldn't be read. Copy it again from the game's share menu.");
  }
  if (!parsed.moves.length) throw new Error("That PGN has no moves in it.");
  const h = parsed.headers;
  const date = h.UTCDate ?? h.Date;
  const time = h.UTCDate && /^\d\d:\d\d:\d\d$/.test(h.UTCTime ?? "") ? `T${h.UTCTime}Z` : "";
  const t = date ? Date.parse(date.replace(/\./g, "-") + time) : NaN;
  const elo = (v?: string) => (v && /^\d+$/.test(v) ? Number(v) : undefined);
  const name = (v: string | undefined, side: string) => (v && v !== "?" ? v : side); // "?" is PGN for unknown
  const url = [h.Link, h.Site].find((v) => v?.startsWith("http"));
  return {
    id: `pgn-${hash(parsed.moves.map((m) => m.lan).join(" ") + (h.White ?? "") + (h.Date ?? ""))}`,
    source: "pgn",
    ...siteId(url),
    url,
    pgn,
    white: name(h.White, "White"),
    black: name(h.Black, "Black"),
    whiteElo: elo(h.WhiteElo),
    blackElo: elo(h.BlackElo),
    result: h.Result ?? "*",
    endTime: Number.isNaN(t) ? Date.now() : t,
    ...(isPgn960(pgn) ? { variant: "chess960" as const } : { opening: h.Opening }),
  };
}
