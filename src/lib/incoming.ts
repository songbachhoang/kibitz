// What another app hands over when you share a game with Matewise: a link, the game's moves (PGN), or a
// position. This says what it is; fetching it is up to the caller (mobile/lib/incoming.ts).
import { USERNAME, type ChesscomRef } from "./importers";
import { LICHESS_RESERVED, metaFromPgn } from "./pgn";
import { SHARE_PATH } from "./share-link";
import { readFen, readPaste, toPgn } from "./tree";
import type { GameMeta, Side } from "./types";

export type Incoming =
  | { kind: "game"; game: GameMeta }
  | { kind: "position"; fen: string }
  /** A link this app made: the packed game after its "#". */
  | { kind: "matewise"; packed: string }
  | { kind: "lichess"; id: string; side?: Side }
  /** `names`: players the link or the words around it mention. */
  | { kind: "chesscom"; ref: ChesscomRef; names: string[] };

export const NOT_A_GAME = "There’s no chess game in that. Share a game from Chess.com or Lichess, or its PGN.";

const UUID = "[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}";
/** /game/live/123, /live/game/123, /game/123 (a live one), /analysis/game/live/123, …with a uuid in place of the number too. */
const CHESSCOM = new RegExp(`chess\\.com/(?:[a-z]{2}(?:_[a-z]{2})?/)?(?:analysis/)?(?:game/(?:(live|daily)/)?|(live|daily)/game/)(\\d+|${UUID})(?![\\w-])`, "i");
const LICHESS = /lichess\.org\/(?:embed\/)?(?:game\/(?:export\/)?)?([A-Za-z0-9]{8})(?:[A-Za-z0-9]{4})?(?:\/(white|black))?(?![\w-]|\/\w)/;
const MATEWISE = new RegExp(`(?:livesoft\\.ca/matewise|matewise:/)${SHARE_PATH}/?#([\\w-]+)`, "i");
const FEN = /(?:^|\s)((?:[pnbrqkPNBRQK1-8]+\/){7}[pnbrqkPNBRQK1-8]+\s+[wb]\s+(?:-|[A-Ha-hKQkq]{1,4})(?:\s+(?:-|[a-h][36]))?(?:\s+\d+\s+\d+)?)(?=\s|$)/;

/** Says what was shared. Throws with a readable message when it isn't a game or a position. */
export function readIncoming(text: string): Incoming {
  const s = text.trim();
  if (!s) throw new Error(NOT_A_GAME);
  let unread: unknown;
  const moves = pgnIn(s);
  if (moves) {
    try {
      return { kind: "game", game: readGame(moves) };
    } catch (e) {
      unread = e; // it may be words around a link: "Round 1. Nf3 …"
    }
  }
  const mate = MATEWISE.exec(s);
  if (mate) return { kind: "matewise", packed: mate[1] };
  const cc = CHESSCOM.exec(s);
  if (cc) return { kind: "chesscom", ref: { type: (cc[1] ?? cc[2] ?? "live").toLowerCase() as ChesscomRef["type"], id: cc[3].toLowerCase() }, names: namesIn(s) };
  const li = LICHESS.exec(s);
  if (li && !LICHESS_RESERVED.has(li[1].toLowerCase())) {
    return { kind: "lichess", id: li[1], ...(li[2] && { side: li[2] === "white" ? "w" : "b" }) };
  }
  const fen = FEN.exec(s);
  if (fen) return { kind: "position", fen: readFen(fen[1]) };
  if (/chess\.com\/.*(computer|bots?\b|coach)/i.test(s)) {
    throw new Error("Chess.com keeps games against its bots to itself. Share that game’s PGN instead of its link.");
  }
  if (unread) throw unread;
  if (/chess\.com|lichess\.org/i.test(s)) throw new Error("That link isn’t to a game. Open the game itself, then share it.");
  throw new Error(NOT_A_GAME);
}

/** The part of the text that's a game: from its first header, or from "1." when there are none. */
function pgnIn(s: string) {
  const at = s.search(/\[[A-Z]\w*\s+["“]/);
  if (at >= 0) return s.slice(at);
  const first = /(?:^|\s)1\.\s*(?:\{[^}]*\}\s*)?(?:[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8]|[O0]-[O0])/.exec(s);
  return first ? s.slice(first.index).trim() : undefined;
}

function readGame(pgn: string): GameMeta {
  if ((pgn.match(/\[Event\s/g)?.length ?? 0) > 1) throw new Error("That’s several games at once. Share one of them.");
  try {
    return metaFromPgn(pgn);
  } catch {
    // Curly quotes, castling with zeros, side lines: the board's reader is more forgiving.
    const { tree, headers } = readPaste(pgn);
    return metaFromPgn(toPgn(tree, headers));
  }
}

/** Players named by a link ("?username=…") or by the words around it ("anna vs ben"). */
function namesIn(s: string) {
  const inLink = /[?&](?:username|player)=([\w-]+)/i.exec(s)?.[1];
  const versus = /@?([\w-]+)(?:\s*\(\d+\))?\s+(?:vs?\.?|against)\s+@?([\w-]+)/i.exec(s.replace(/https?:\S+/g, " "));
  return [inLink, versus?.[1], versus?.[2]].filter((n, i, all): n is string => !!n && USERNAME.test(n) && all.indexOf(n) === i);
}
