// A board where you move both sides: the moves with their side lines. It's kept as a tree (the first
// move after each position is the main line, the others are side lines) and saved as a PGN with
// variations, so a saved one is a game like any other: the review reads its main line.
import { Chess } from "chess.js";
import { checkFen, is960, pgn960, readRights } from "./chess960";
import { bookPrefix, START_FEN } from "./openings";
import { metaFromPgn, pliesBefore } from "./pgn";
import type { GameMeta, Side } from "./types";

export type TreeMove = {
  uci: string;
  san: string;
  /** The position after it. */
  fen: string;
  /** Its comment in the PGN it came from (clock times, notes): kept, so saving loses nothing. */
  note?: string;
  kids: TreeMove[];
};
export type Tree = { start: string; kids: TreeMove[] };
/** Where you are: which move was taken at each step. [] is the start position. */
export type Path = number[];

export const newTree = (start = START_FEN): Tree => ({ start, kids: [] });

/** The moves from the start to `path`. */
export function movesTo(t: Tree, path: Path): TreeMove[] {
  const out: TreeMove[] = [];
  let kids = t.kids;
  for (const i of path) {
    const m = kids[i];
    if (!m) break;
    out.push(m);
    kids = m.kids;
  }
  return out;
}

export const fenAt = (t: Tree, path: Path) => movesTo(t, path).at(-1)?.fen ?? t.start;
export const kidsAt = (t: Tree, path: Path) => (path.length ? (movesTo(t, path).at(-1)?.kids ?? []) : t.kids);
/** Side lines take another move than the first at some step. */
export const onMainLine = (path: Path) => path.every((i) => i === 0);

/** The whole line through `path`, on to its end. */
export function lineEnd(t: Tree, path: Path): Path {
  const out = [...path];
  for (let kids = kidsAt(t, path); kids.length; kids = kids[0].kids) out.push(0);
  return out;
}

export function mainLine(t: Tree): TreeMove[] {
  return movesTo(t, lineEnd(t, []));
}

/** The tree with the moves after `path` replaced. */
function withKids(t: Tree, path: Path, change: (kids: TreeMove[]) => TreeMove[]): Tree {
  const go = (kids: TreeMove[], at: number): TreeMove[] =>
    at === path.length ? change(kids) : kids.map((m, i) => (i === path[at] ? { ...m, kids: go(m.kids, at + 1) } : m));
  return { ...t, kids: go(t.kids, 0) };
}

/** Plays a move at `path`: goes along when the tree has it, else adds it (a side line when it's not the first). */
export function playMove(t: Tree, path: Path, uci: string): { tree: Tree; path: Path } | undefined {
  const kids = kidsAt(t, path);
  const known = kids.findIndex((m) => m.uci === uci);
  if (known >= 0) return { tree: t, path: [...path, known] };
  try {
    const m = new Chess(fenAt(t, path)).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    return { tree: withKids(t, path, (k) => [...k, { uci: m.lan, san: m.san, fen: m.after, kids: [] }]), path: [...path, kids.length] };
  } catch {
    return undefined;
  }
}

/** Takes out the move at `path` and everything after it. */
export function removeMove(t: Tree, path: Path): { tree: Tree; path: Path } {
  if (!path.length) return { tree: { ...t, kids: [] }, path };
  const parent = path.slice(0, -1);
  return { tree: withKids(t, parent, (k) => k.filter((_, i) => i !== path.at(-1))), path: parent };
}

/** Makes the line through `path` the main line. */
export function makeMain(t: Tree, path: Path): { tree: Tree; path: Path } {
  let tree = t;
  for (const [at, i] of path.entries()) if (i > 0) tree = withKids(tree, Array(at).fill(0), (k) => [k[i], ...k.filter((_, j) => j !== i)]);
  return { tree, path: path.map(() => 0) };
}

// ---- The move list -----------------------------------------------------------------------------

export type Token = { kind: "move"; path: Path; label: string; depth: number } | { kind: "open" | "close"; depth: number; key: string };

/** The moves in reading order, side lines in brackets after the move they replace. */
export function tokens(t: Tree): Token[] {
  const out: Token[] = [];
  const label = (m: TreeMove, ply: number, numbered: boolean) => {
    const n = Math.ceil(ply / 2);
    return ply % 2 === 1 ? `${n}.${m.san}` : numbered ? `${n}…${m.san}` : m.san;
  };
  const line = (from: TreeMove[], at: Path, startPly: number, depth: number, numberFirst: boolean) => {
    let kids = from;
    let path = at;
    let ply = startPly;
    let numbered = numberFirst;
    while (kids.length) {
      const [main, ...others] = kids;
      out.push({ kind: "move", path: [...path, 0], label: label(main, ply, numbered), depth });
      others.forEach((m, i) => {
        const p = [...path, i + 1];
        out.push({ kind: "open", depth: depth + 1, key: `(${p.join()}` });
        out.push({ kind: "move", path: p, label: label(m, ply, true), depth: depth + 1 });
        line(m.kids, p, ply + 1, depth + 1, false);
        out.push({ kind: "close", depth: depth + 1, key: `)${p.join()}` });
      });
      numbered = others.length > 0;
      path = [...path, 0];
      kids = main.kids;
      ply++;
    }
  };
  line(t.kids, [], pliesBefore(t.start) + 1, 0, true);
  return out;
}

// ---- PGN ---------------------------------------------------------------------------------------

const RESULTS = ["1-0", "0-1", "1/2-1/2", "*"];
const TOKEN = /\{[^}]*\}|;[^\n]*|\$\d+|1-0|0-1|1\/2-1\/2|\*|\d+\.+|[()]|[^\s(){};$.]+/g;

function readHeaders(pgn: string) {
  const headers: Record<string, string> = {};
  const body = pgn.replace(/\[\s*([A-Za-z0-9_]+)\s+"((?:[^"\\]|\\.)*)"\s*\]/g, (_, k: string, v: string) => {
    headers[k] = v.replace(/\\(.)/g, "$1");
    return "";
  });
  return { headers, body };
}

/** A PGN as a tree, side lines and comments included. Throws when a main-line move can't be played. */
export function fromPgn(pgn: string): { tree: Tree; headers: Record<string, string> } {
  const { headers, body } = readHeaders(pgn960(pgn));
  const tree = newTree(headers.FEN ?? START_FEN);
  type Spot = { kids: TreeMove[]; fen: string };
  // One line being read: the board after its last move, that move, and where it was played from.
  type Line = { board: Chess; next: Spot; last?: { move: TreeMove; from: Spot } };
  let line: Line = { board: new Chess(tree.start), next: { kids: tree.kids, fen: tree.start } };
  const outer: Line[] = [];
  let skipping = 0; // brackets deep in a side line that can't be played
  for (const [raw] of body.matchAll(TOKEN)) {
    if (skipping) {
      if (raw === "(") skipping++;
      else if (raw === ")" && --skipping === 0) line = outer.pop()!;
      continue;
    }
    if (raw === "(") {
      outer.push(line);
      if (line.last) line = { board: new Chess(line.last.from.fen), next: line.last.from };
      else skipping = 1;
      continue;
    }
    if (raw === ")") {
      line = outer.pop() ?? line;
      continue;
    }
    if (raw[0] === "{") {
      const note = raw.slice(1, -1).trim();
      if (line.last && note) line.last.move.note = line.last.move.note ? `${line.last.move.note} ${note}` : note;
      continue;
    }
    if (RESULTS.includes(raw)) {
      if (!outer.length) break; // the end of the first game
      continue;
    }
    if (/^(;|\$|\d+\.)/.test(raw) || /^[!?]+$/.test(raw) || /^\d+$/.test(raw)) continue;
    const san = raw.replace(/[!?]+$/, "").replace(/0-0-0/, "O-O-O").replace(/0-0/, "O-O");
    try {
      const m = line.board.move(san, { strict: false });
      const from = line.next;
      let move = from.kids.find((k) => k.uci === m.lan);
      if (!move) {
        move = { uci: m.lan, san: m.san, fen: m.after, kids: [] };
        from.kids.push(move);
      }
      line.last = { move, from };
      line.next = { kids: move.kids, fen: move.fen };
    } catch {
      if (!outer.length) throw new Error(`“${raw.slice(0, 12)}” isn’t a move here.`);
      skipping = 1;
    }
  }
  return { tree, headers };
}

const ROSTER = ["Event", "Site", "Date", "Round", "White", "Black", "Result"];

/** The tree as a PGN, side lines in brackets. */
export function toPgn(t: Tree, headers: Record<string, string> = {}): string {
  const all: Record<string, string> = { ...headers };
  delete all.SetUp;
  delete all.FEN;
  delete all.Variant;
  if (t.start !== START_FEN) Object.assign(all, { SetUp: "1", FEN: t.start });
  if (is960(t.start)) all.Variant = "Chess960";
  const result = all.Result ?? "*";
  const names = [...ROSTER, ...Object.keys(all).filter((k) => !ROSTER.includes(k))];
  const head = names.map((k) => `[${k} "${(all[k] ?? (k === "Date" ? "????.??.??" : k === "Result" ? "*" : "?")).replace(/["\\]/g, "\\$&")}"]`);
  const out: string[] = [];
  const add = (m: TreeMove, ply: number, numbered: boolean) => {
    if (ply % 2 === 1) out.push(`${Math.ceil(ply / 2)}.`);
    else if (numbered) out.push(`${Math.ceil(ply / 2)}...`);
    out.push(m.san);
    if (m.note) out.push(`{${m.note.replace(/[{}]/g, "")}}`);
  };
  const line = (from: TreeMove[], startPly: number, numberFirst: boolean) => {
    let numbered = numberFirst;
    for (let kids = from, ply = startPly; kids.length; kids = kids[0].kids, ply++) {
      const [main, ...others] = kids;
      add(main, ply, numbered);
      for (const m of others) {
        out.push("(");
        add(m, ply, true);
        line(m.kids, ply + 1, !!m.note);
        out.push(")");
      }
      numbered = others.length > 0 || !!main.note;
    }
  };
  line(t.kids, pliesBefore(t.start) + 1, true);
  return `${head.join("\n")}\n\n${[...out, result].join(" ").replaceAll("( ", "(").replaceAll(" )", ")")}\n`;
}

// ---- Pasting -----------------------------------------------------------------------------------

const PLACEMENT = /^[pnbrqkPNBRQK1-8]+(\/[pnbrqkPNBRQK1-8]+){7}/;

/** A position as pasted, with what's missing filled in. Throws with a readable message when it can't be played. */
export function readFen(text: string): string {
  const [placement, turn = "w", castling = "-", ep = "-", half = "0", full = "1"] = text.trim().split(/\s+/);
  const fen = readRights([placement, turn, castling, ep, half, full].join(" "));
  const check = checkFen(fen);
  if (!check.ok) throw new Error("That position can’t be set up. Copy the whole FEN again.");
  // Positions no game can reach stop the engine: too many pieces, or a king that could be taken.
  const count = (side: RegExp) => placement.replace(/[^a-zA-Z]/g, "").match(side)?.length ?? 0;
  if (count(/[A-Z]/g) > 16 || count(/[a-z]/g) > 16) throw new Error("One side has more than 16 pieces in that position.");
  const other = new Chess([placement, turn === "w" ? "b" : "w", "-", "-", "0", "1"].join(" "));
  if (other.isCheck()) throw new Error(`It’s ${turn === "w" ? "White" : "Black"}’s turn there, but the other king is in check.`);
  return fen;
}

export type Pasted = { tree: Tree; headers: Record<string, string> };

/** What was pasted: a position (FEN) or a game (PGN, or just its moves). */
export function readPaste(text: string): Pasted {
  // Phones and messaging apps change "..." and straight quotes, and add invisible characters.
  const s = text
    .replaceAll("…", "...")
    .replace(/[“”]/g, '"')
    .replace(/[\u200B-\u200D\u2060\uFEFF]/g, "")
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .trim();
  if (!s) throw new Error("Paste a game’s moves or a position first.");
  if (PLACEMENT.test(s)) return { tree: newTree(readFen(s)), headers: {} };
  if (/^https?:\/\/\S+$/.test(s)) throw new Error("That’s a link. Copy the game’s PGN or the position’s FEN from its share menu.");
  const { FEN } = readHeaders(s).headers;
  if (FEN) readFen(FEN);
  const got = fromPgn(s);
  if (!got.tree.kids.length) throw new Error("There are no moves in that. Copy the game’s PGN from its share menu.");
  return got;
}

// ---- Saving ------------------------------------------------------------------------------------

export type Board = {
  tree: Tree;
  path: Path;
  flipped: boolean;
  headers: Record<string, string>;
  /** The saved game this board shows, if any. */
  game?: GameMeta;
};

export const emptyBoard = (start?: string): Board => ({ tree: newTree(start), path: [], flipped: false, headers: {} });

/** A saved game on the board, at one of its positions. */
export function boardOfGame(game: GameMeta, ply = 0, side?: Side): Board {
  const { tree, headers } = fromPgn(game.pgn);
  return { tree, headers, path: lineEnd(tree, []).slice(0, ply), flipped: side === "b", game };
}

const lineKey = (t: Tree) => `${t.start} ${mainLine(t).map((m) => m.uci).join(" ")}`;
export const sameMainLine = (a: string, b: string) => lineKey(fromPgn(a).tree) === lineKey(fromPgn(b).tree);

/**
 * Two versions of one game as one PGN: the moves of `a`, and what `b` has beyond them (a side line, or
 * the line played further). Undefined when `b` adds nothing.
 */
export function joinLines(a: string, b: string): string | undefined {
  if (a === b) return undefined;
  const mine = fromPgn(a);
  const theirs = fromPgn(b).tree;
  if (mine.tree.start !== theirs.start) return undefined;
  let added = false;
  const join = (x: TreeMove[], y: TreeMove[]): TreeMove[] => {
    const more = y.filter((m) => !x.some((k) => k.uci === m.uci));
    if (more.length) added = true;
    return [...x.map((m) => ({ ...m, kids: join(m.kids, y.find((k) => k.uci === m.uci)?.kids ?? []) })), ...more];
  };
  const tree = { ...mine.tree, kids: join(mine.tree.kids, theirs.kids) };
  return added ? toPgn(tree, mine.headers) : undefined;
}

/** How the main line ended on the board; "*" when it just stops. */
function resultOf(t: Tree): string {
  const c = new Chess(mainLine(t).at(-1)?.fen ?? t.start);
  if (c.isCheckmate()) return c.turn() === "w" ? "0-1" : "1-0";
  return c.isStalemate() || c.isInsufficientMaterial() ? "1/2-1/2" : "*";
}

/**
 * A game neither side of which is you: made here with both sides moved, pasted without players, or sent by
 * someone. `side` is yours when your username is one of its players.
 */
export const nobodys = (g: GameMeta & { side?: Side }) => !g.you && ((g.white === "White" && g.black === "Black") || (!!g.shared && !g.side));

export const madeHere = (g: GameMeta) => g.id.startsWith("board-");

/**
 * The board as a saved game. Side lines are added to the game it came from as long as that game's own
 * moves stay as they were played; change those and it's saved as a new game.
 */
export function toSaved(b: Board, now: number): GameMeta {
  if (b.game && lineKey(b.tree) === lineKey(fromPgn(b.game.pgn).tree)) return { ...b.game, pgn: toPgn(b.tree, b.headers) };
  // A pasted game with its own moves keeps its players, its result and its site's id.
  const pasted = !b.game && b.headers.White && b.headers.Black && b.headers.White !== "?";
  if (pasted) return metaFromPgn(toPgn(b.tree, b.headers));
  const result = resultOf(b.tree);
  const d = new Date(now);
  const date = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join(".");
  const headers = { Event: "Matewise analysis", Site: "Matewise", Date: date, White: "White", Black: "Black", Result: result };
  return {
    id: b.game && madeHere(b.game) ? b.game.id : `board-${now.toString(36)}`,
    source: "matewise",
    pgn: toPgn(b.tree, headers),
    white: "White",
    black: "Black",
    result,
    endTime: now,
    ...(is960(b.tree.start) ? { variant: "chess960" as const } : { opening: openingAt(b.tree, lineEnd(b.tree, [])) }),
    from: b.game && !madeHere(b.game) ? `From ${b.game.white} vs ${b.game.black}` : "Both sides",
  };
}

/** The opening the line to `path` went through, while it's in the book's names. */
export const openingAt = (t: Tree, path: Path) => bookPrefix([t.start, ...movesTo(t, path).map((m) => m.fen)]).opening?.name;
