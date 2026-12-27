// A whole game inside a link, so sharing one needs no server. The game sits after the "#", which a
// browser keeps to itself: whoever hosts the page never sees it. Each move is stored as its place among
// the legal moves there, which takes under a byte, so even a long game fits in a message.
import { Chess } from "chess.js";
import { START_FEN } from "./openings";
import { metaFromPgn } from "./pgn";
import { fromPgn, mainLine, newTree, readFen, toPgn, type TreeMove } from "./tree";
import type { GameMeta, Side } from "./types";

/** Where a link opens its game, and from whose side. `find`: the move at `ply` is there to be found. */
export type LinkSpot = { ply?: number; side?: Side; find?: boolean };
export type Shared = { game: GameMeta; ply: number; side?: Side; find: boolean };

/** The links end in this path; the site's app-link files name it, so it can't change once links are out. */
export const SHARE_PATH = "/g";

const VERSION = 1;
const RESULTS = ["*", "1-0", "0-1", "1/2-1/2"];
const SIDES = [undefined, "w", "b"] as const;
const PACE = [undefined, "bullet", "blitz", "rapid", "classical", "daily"];
const SITES = [undefined, "chesscom-live-", "chesscom-daily-", "lichess-"];
const DAY = 86_400_000;
const MAX_NAME = 40;
const MAX_PLIES = 1200;
const BROKEN = "That link is incomplete. Ask for it again, or copy all of it.";

// ---- Bytes -------------------------------------------------------------------------------------

const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

function toText(bytes: number[]) {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    out += ABC[n >> 18] + ABC[(n >> 12) & 63] + ABC[(n >> 6) & 63] + ABC[n & 63];
  }
  return out.slice(0, Math.ceil((bytes.length * 4) / 3));
}

function fromText(text: string) {
  const out: number[] = [];
  let bits = 0;
  let held = 0;
  for (const c of text) {
    const v = ABC.indexOf(c);
    if (v < 0) throw new Error(BROKEN);
    held = ((held << 6) | v) & 0xffff;
    bits += 6;
    if (bits >= 8) out.push((held >> (bits -= 8)) & 255);
  }
  return out;
}

const utf8 = (s: string) => encodeURIComponent(s).match(/%..|./g)?.map((c) => (c.length === 3 ? parseInt(c.slice(1), 16) : c.charCodeAt(0))) ?? [];

/** Two bytes that tell a cut-off or mistyped link from a whole one. */
function checksum(bytes: number[]) {
  let h = 2166136261;
  for (const b of bytes) h = Math.imul(h ^ b, 16777619);
  return [(h >>> 8) & 255, h & 255];
}

function writer() {
  const bytes: number[] = [];
  const num = (n: number) => {
    let x = Math.max(0, Math.floor(n) || 0);
    for (; x > 127; x = Math.floor(x / 128)) bytes.push((x % 128) | 128);
    bytes.push(x);
  };
  const str = (s: string) => {
    const b = utf8(s);
    num(b.length);
    bytes.push(...b);
  };
  return { bytes, num, str };
}

function reader(bytes: number[]) {
  let at = 0;
  const byte = () => {
    if (at >= bytes.length) throw new Error(BROKEN);
    return bytes[at++];
  };
  const num = () => {
    let x = 0;
    for (let unit = 1; unit < 2 ** 50; unit *= 128) {
      const b = byte();
      x += (b & 127) * unit;
      if (b < 128) return x;
    }
    throw new Error(BROKEN);
  };
  const str = () => decodeURIComponent(Array.from({ length: Math.min(num(), 400) }, () => `%${byte().toString(16).padStart(2, "0")}`).join(""));
  return { byte, num, str, rest: () => bytes.slice(at) };
}

// ---- Moves -------------------------------------------------------------------------------------

/** The legal moves in an order that never depends on how chess.js finds them. */
const choices = (c: Chess) => c.moves().sort();

function packMoves(start: string, moves: TreeMove[]) {
  const board = new Chess(start);
  const steps = moves.map((m) => {
    const all = choices(board);
    const i = all.indexOf(board.move(m.san).san);
    return [i, all.length];
  });
  // One big number: the first move is its remainder, so reading it back goes in playing order.
  let n = BigInt(0);
  for (const [i, of] of steps.reverse()) n = n * BigInt(of) + BigInt(i);
  const hex = n.toString(16);
  return (hex.length % 2 ? `0${hex}` : hex).match(/../g)!.map((h) => parseInt(h, 16));
}

function unpackMoves(start: string, count: number, bytes: number[]) {
  const board = new Chess(start);
  const tree = newTree(start);
  let kids = tree.kids;
  let n = BigInt(`0x${bytes.map((b) => b.toString(16).padStart(2, "0")).join("") || "0"}`);
  for (let i = 0; i < count; i++) {
    const all = choices(board);
    if (!all.length) throw new Error(BROKEN);
    const m = board.move(all[Number(n % BigInt(all.length))]);
    n /= BigInt(all.length);
    const next: TreeMove = { uci: m.lan, san: m.san, fen: m.after, kids: [] };
    kids.push(next);
    kids = next.kids;
  }
  return tree;
}

// ---- Links -------------------------------------------------------------------------------------

const index = <T>(list: readonly T[], x: T) => Math.max(0, list.indexOf(x));
/** A name that fits, without what would break the PGN it goes into. */
const cut = (name: string) => [...name.replace(/[\p{Cc}\p{Cf}"\\]/gu, "").trim()].slice(0, MAX_NAME).join("");

/** The game as link text. Its own moves only: side lines and clock times stay on the phone. */
export function packGame(game: GameMeta, at: LinkSpot = {}): string {
  const { tree } = fromPgn(game.pgn);
  const moves = mainLine(tree);
  const start = tree.start === START_FEN ? undefined : tree.start;
  const site = SITES.findIndex((s) => s && game.id.startsWith(s) && /^[A-Za-z0-9]+$/.test(game.id.slice(s.length)));
  const w = writer();
  w.num(VERSION);
  w.num(index(RESULTS, game.result) + 4 * index(SIDES, at.side) + 12 * (start ? 1 : 0) + 24 * Math.max(0, site) + 96 * (at.find ? 1 : 0));
  // Chess960 can start from the ordinary position too, so the position alone doesn't say it.
  w.num(index(PACE, game.timeClass) + (game.variant ? 8 : 0));
  w.num(at.ply ?? 0);
  w.num(game.endTime / DAY);
  w.num(game.whiteElo ?? 0);
  w.num(game.blackElo ?? 0);
  w.str(cut(game.white));
  w.str(cut(game.black));
  if (start) w.str(start);
  if (site > 0) w.str(game.id.slice(SITES[site]!.length));
  w.num(moves.length);
  w.bytes.push(...packMoves(tree.start, moves));
  return toText([...w.bytes, ...checksum(w.bytes)]);
}

/** The game in a link (or in just its text after the "#"). Throws with a readable message when it isn't whole. */
export function unpackGame(link: string): Shared {
  const all = fromText(link.trim().replace(/^.*#/, ""));
  const bytes = all.slice(0, -2);
  if (bytes.length < 8 || checksum(bytes).join() !== all.slice(-2).join()) throw new Error(BROKEN);
  const r = reader(bytes);
  if (r.num() !== VERSION) throw new Error("This link needs a newer version of the app. Update it and open the link again.");
  const flags = r.num();
  const result = RESULTS[flags % 4];
  const side = SIDES[Math.floor(flags / 4) % 3];
  const site = SITES[Math.floor(flags / 24) % 4];
  const find = flags >= 96;
  const kind = r.num();
  const timeClass = PACE[kind % 8];
  const ply = r.num();
  const date = new Date(r.num() * DAY);
  const elo = { WhiteElo: r.num(), BlackElo: r.num() };
  const white = cut(r.str()) || "White";
  const black = cut(r.str()) || "Black";
  const start = Math.floor(flags / 12) % 2 ? readFen(r.str()) : START_FEN;
  const siteId = site && r.str().replace(/[^A-Za-z0-9]/g, "");
  const count = r.num();
  if (!count || count > MAX_PLIES) throw new Error(BROKEN);
  const tree = unpackMoves(start, count, r.rest());
  const url = siteId && (site === "lichess-" ? `https://lichess.org/${siteId}` : `https://www.chess.com/game/${site === "chesscom-live-" ? "live" : "daily"}/${siteId}`);
  const headers: Record<string, string> = { White: white, Black: black, Result: result };
  if (!Number.isNaN(date.getTime())) headers.Date = date.toISOString().slice(0, 10).replaceAll("-", ".");
  for (const [k, v] of Object.entries(elo)) if (v) headers[k] = String(v);
  if (url) headers.Link = url;
  const game = metaFromPgn(toPgn(tree, headers));
  if (kind >= 8) Object.assign(game, { variant: "chess960", opening: undefined });
  return { game: { ...game, ...(timeClass && { timeClass }) }, ply: Math.min(ply, count), side, find: find && ply > 0 };
}
