import { Chess, type Move } from "chess.js";
import type { GameMeta } from "./types";

export type ParsedGame = {
  moves: Move[];
  fens: string[]; // length = moves + 1
  headers: Record<string, string>;
};

export function parseGame(pgn: string): ParsedGame {
  const chess = new Chess();
  chess.loadPgn(pgn, { strict: false });
  const moves = chess.history({ verbose: true });
  const fens = moves.length ? [moves[0].before, ...moves.map((m) => m.after)] : [chess.fen()];
  return { moves, fens, headers: chess.getHeaders() };
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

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
  const t = date ? Date.parse(date.replace(/\./g, "-")) : NaN;
  const elo = (v?: string) => (v && /^\d+$/.test(v) ? Number(v) : undefined);
  return {
    id: `pgn-${hash(parsed.moves.map((m) => m.lan).join(" ") + (h.White ?? "") + (h.Date ?? ""))}`,
    source: "pgn",
    url: [h.Link, h.Site].find((v) => v?.startsWith("http")),
    pgn,
    white: h.White ?? "White",
    black: h.Black ?? "Black",
    whiteElo: elo(h.WhiteElo),
    blackElo: elo(h.BlackElo),
    result: h.Result ?? "*",
    endTime: Number.isNaN(t) ? Date.now() : t,
    opening: h.Opening,
  };
}
