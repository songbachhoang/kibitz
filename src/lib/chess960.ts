// Chess960 (Fischer random): the pieces behind the pawns start in one of 960 orders, and the king
// castles from wherever he stands. chess.js 1.4 only knows ordinary castling, so this teaches it.
//
// A position says for itself that it's Chess960: its castling rights name the rooks' files ("HFhf", as
// Chess.com and Stockfish write it) instead of "KQkq". Every other position runs chess.js's own code,
// untouched. Castling is the king taking his own rook ("f1h1"), as Stockfish plays it; its name stays O-O.
//
// The board on the phone makes its own Chess, so the class itself is extended, once, when this loads.
import { Chess, validateFen, type Move, type Square } from "chess.js";

type Color = "w" | "b";
type Rights = Record<Color, number>;
type Internal = { color: Color; from: number; to: number; piece: string; captured?: string; promotion?: string; flags: number };
type Entry = { move: Internal; kings: Rights; turn: Color; castling: Rights; epSquare: number; halfMoves: number; moveNumber: number };
type RookFiles = Record<Color, { k?: number; q?: number }>;

/** The parts of chess.js's Chess used here. They're private, so an update of chess.js needs the tests run again. */
type Inside = {
  _rooks?: RookFiles;
  _board: ({ type: string; color: Color } | undefined)[];
  _kings: Rights;
  _castling: Rights;
  _turn: Color;
  _epSquare: number;
  _halfMoves: number;
  _moveNumber: number;
  _hash: bigint;
  _history: Entry[];
  clear(o?: { preserveHeaders?: boolean }): void;
  load(fen: string, o?: { skipValidation?: boolean; preserveHeaders?: boolean }): void;
  fen(o?: { forceEnpassantSquare?: boolean }): string;
  _updateSetup(fen: string): void;
  _updateCastlingRights(): void;
  _computeHash(): bigint;
  _castlingKey(): bigint;
  _attacked(by: Color, square: number): boolean;
  _isKingAttacked(color: Color): boolean;
  _moves(o?: { legal?: boolean; piece?: string; square?: string }): Internal[];
  _push(m: Internal): void;
  _makeMove(m: Internal): void;
  _undoMove(): Internal | null;
};

const K_SIDE = 32;
const Q_SIDE = 64;
const HOME: Rights = { w: 0x70, b: 0 }; // a1 and a8 on chess.js's board
const FILES = "abcdefgh";
const EMPTY = -1;

const field = (fen: string) => fen.trim().split(/\s+/)[2] ?? "-";
/** Whether a position's castling rights are written the Chess960 way. */
export const is960 = (fen: string) => /[A-Ha-h]/.test(field(fen));

/** The back rank of a FEN as eight characters, "." for an empty square. */
const rankOf = (fen: string, color: Color) => {
  const rows = fen.trim().split(/\s+/)[0].split("/");
  return (rows[color === "w" ? 7 : 0] ?? "").replace(/\d/g, (n) => ".".repeat(Number(n)));
};
const letter = (color: Color, file: number) => (color === "w" ? FILES[file].toUpperCase() : FILES[file]);

/** Which rooks may castle, by file. Rights that don't fit the board are left out. */
function readRooks(fen: string): RookFiles {
  const out: RookFiles = { w: {}, b: {} };
  for (const c of field(fen)) {
    const file = FILES.indexOf(c.toLowerCase());
    if (file < 0) continue;
    const color: Color = c < "a" ? "w" : "b";
    const rank = rankOf(fen, color);
    const king = rank.indexOf(color === "w" ? "K" : "k");
    if (king < 0 || rank[file] !== (color === "w" ? "R" : "r")) continue;
    out[color][file > king ? "k" : "q"] = file;
  }
  return out;
}

const plain = (r: RookFiles) => [r.w.k !== undefined && "K", r.w.q !== undefined && "Q", r.b.k !== undefined && "k", r.b.q !== undefined && "q"].filter(Boolean).join("") || "-";

/** The same position with its rights in chess.js's letters, for its FEN checks. */
function asPlain(fen: string) {
  const f = fen.trim().split(/\s+/);
  f[2] = plain(readRooks(fen));
  return f.join(" ");
}

/** chess.js's check of a FEN, for Chess960 positions too. */
export const checkFen = (fen: string) => validateFen(is960(fen) ? asPlain(fen) : fen);

/**
 * A position from a Chess960 game, with its rights written the Chess960 way. Lichess writes "KQkq": the
 * outermost rook on that side.
 */
export function to960(fen: string): string {
  if (is960(fen)) return fen;
  const f = fen.trim().split(/\s+/);
  const rights = [...(f[2] ?? "-")].map((c) => {
    if (!/[KQkq]/.test(c)) return "";
    const color: Color = c < "a" ? "w" : "b";
    const rank = rankOf(fen, color);
    const rook = color === "w" ? "R" : "r";
    const king = rank.indexOf(color === "w" ? "K" : "k");
    const file = c.toLowerCase() === "k" ? rank.lastIndexOf(rook) : rank.indexOf(rook);
    return king < 0 || file < 0 || file > king !== (c.toLowerCase() === "k") ? "" : letter(color, file);
  });
  f[2] = rights.join("") || "-";
  return f.join(" ");
}

/** Castling the ordinary way needs the king on the e-file and the rook in its corner. */
const ordinary = (fen: string) =>
  [...field(fen)].every((c) => {
    const color: Color = c < "a" ? "w" : "b";
    const rank = rankOf(fen, color);
    const [k, r] = color === "w" ? ["K", "R"] : ["k", "r"];
    return c === "-" || (rank[4] === k && rank[c.toLowerCase() === "k" ? 7 : 0] === r);
  });

/**
 * A position copied from anywhere: "KQkq" with the king or a rook off its usual square means Chess960, as
 * long as every one of those rights has a rook. Otherwise they're left over, and chess.js drops them.
 */
export function readRights(fen: string): string {
  if (is960(fen) || ordinary(fen)) return fen;
  const as960 = to960(fen);
  return field(as960).length === field(fen).length ? as960 : fen;
}

const VARIANT = /\[\s*Variant\s+"(?:chess ?960|fischer ?random[^"]*)"\s*\]/i;
/** Whether a PGN is a Chess960 game: it says so, or its first position does. */
export const isPgn960 = (pgn: string) => VARIANT.test(pgn) || is960(/\[\s*FEN\s+"([^"]+)"/.exec(pgn)?.[1] ?? "");

/** A PGN with its Chess960 start written so chess.js can castle from it. Other PGNs come back as they are. */
export function pgn960(pgn: string): string {
  const read = VARIANT.test(pgn) ? to960 : readRights;
  return pgn.replace(/(\[\s*FEN\s+")([^"]+)("\s*\])/, (_, a: string, fen: string, b: string) => a + read(fen) + b);
}

// ---- The 960 starting positions ----------------------------------------------------------------

export const COUNT = 960;
/** The ordinary starting position's number. */
export const CLASSIC = 518;
const KNIGHTS = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]];

/** The pieces of start number 0–959, a-file first ("RNBQKBNR" is 518): Reinhard Scharnagl's numbering. */
export function backRank(n: number): string {
  const at: string[] = Array(8).fill("");
  const free = () => at.flatMap((p, i) => (p ? [] : [i]));
  let rest = n;
  at[(rest % 4) * 2 + 1] = "B";
  rest = Math.floor(rest / 4);
  at[(rest % 4) * 2] = "B";
  rest = Math.floor(rest / 4);
  at[free()[rest % 6]] = "Q";
  rest = Math.floor(rest / 6);
  const f = free();
  for (const i of KNIGHTS[rest]) at[f[i]] = "N";
  free().forEach((square, i) => (at[square] = "RKR"[i]));
  return at.join("");
}

export function startFen(n: number): string {
  const rank = backRank(n);
  const rights = letter("w", rank.lastIndexOf("R")) + letter("w", rank.indexOf("R"));
  return `${rank.toLowerCase()}/pppppppp/8/8/8/8/PPPPPPPP/${rank} w ${rights}${rights.toLowerCase()} - 0 1`;
}

/** The number of a Chess960 start position. Undefined for any other, the ordinary start included. */
export function startNumber(fen: string): number | undefined {
  const rank = rankOf(fen, "w");
  if (!is960(fen)) return undefined;
  if (!fen.startsWith(`${rank.toLowerCase()}/pppppppp/8/8/8/8/PPPPPPPP/${rank} w`)) return undefined;
  for (let n = 0; n < COUNT; n++) if (backRank(n) === rank) return n;
  return undefined;
}

/** "Chess960, position 518": what a game from this start is called. */
export const TITLE = "Chess960";
export const titleOf = (n: number) => `${TITLE}, position ${n}`;
/** "Chess960" for a list, unless what the game was started from says so already. */
export const variantName = (g: { variant?: string; from?: string }) => (g.variant && !g.from?.startsWith(TITLE) ? TITLE : undefined);

// ---- Castling on the board ---------------------------------------------------------------------

/** Where the king lands: his own square after most moves, the g- or c-file when he takes his rook. */
export function landing(before: string, uci: string): Square {
  const to = uci.slice(2, 4) as Square;
  if (!is960(before)) return to;
  const c = new Chess(before);
  const [king, rook] = [c.get(uci.slice(0, 2) as Square), c.get(to)];
  if (king?.type !== "k" || rook?.type !== "r" || king.color !== rook.color) return to;
  return `${uci[2] > uci[0] ? "g" : "c"}${uci[1]}` as Square;
}

/** The castling moves you have in a Chess960 position. */
export function castles960(fen: string): { uci: string; short: boolean }[] {
  if (!is960(fen)) return [];
  return new Chess(fen)
    .moves({ verbose: true, piece: "k" })
    .filter((m) => /[kq]/.test(m.flags))
    .map((m) => ({ uci: m.lan, short: m.flags.includes("k") }));
}

/** The square the moved piece stands on after a move: `move.to`, but for a king who castled the Chess960 way. */
export const landed = (m: Move): Square => landing(m.before, m.from + m.to);

/** Whether a move is Chess960 castling: the board library can't draw it, so the caller sets the position. */
export const castled960 = (m: Pick<Move, "before" | "flags">) => /[kq]/.test(m.flags) && is960(m.before);

// ---- chess.js ----------------------------------------------------------------------------------

const PATCHED = Symbol.for("matewise.chess960");

function teach(proto: Inside & { [PATCHED]?: true }) {
  if (proto[PATCHED]) return;
  proto[PATCHED] = true;
  const { clear, load, fen, _updateCastlingRights, _moves, _makeMove, _undoMove } = proto;

  const setRights = (c: Inside, rights: Rights) => {
    c._hash ^= c._castlingKey();
    c._castling = rights;
    c._hash ^= c._castlingKey();
  };
  const isCastle = (c: Inside, m: Internal) => !!c._rooks && (m.flags & (K_SIDE | Q_SIDE)) !== 0;
  /** From and to squares of the king and the rook, for one side's castling. */
  const squares = (c: Inside, color: Color, side: number) => {
    const file = c._rooks![color][side === K_SIDE ? "k" : "q"];
    const home = HOME[color];
    return { king: c._kings[color], rook: file === undefined ? EMPTY : home + file, kingTo: home + (side === K_SIDE ? 6 : 2), rookTo: home + (side === K_SIDE ? 5 : 3) };
  };

  proto.clear = function (o) {
    this._rooks = undefined;
    clear.call(this, o);
  };

  proto.load = function (text, o) {
    if (!is960(text)) return load.call(this, text, o);
    load.call(this, asPlain(text), o);
    this._rooks = readRooks(text);
    this._updateSetup(this.fen()); // the PGN header has to say it's Chess960
  };

  proto.fen = function (o) {
    const text = fen.call(this, o);
    if (!this._rooks) return text;
    const f = text.split(" ");
    const has = (color: Color, side: number) => (this._castling[color] & side) !== 0;
    f[2] =
      (["w", "b"] as const)
        .flatMap((color) => [
          has(color, K_SIDE) ? letter(color, this._rooks![color].k!) : "",
          has(color, Q_SIDE) ? letter(color, this._rooks![color].q!) : "",
        ])
        .join("") || "-";
    return f.join(" ");
  };

  proto._updateCastlingRights = function () {
    if (!this._rooks) return _updateCastlingRights.call(this);
    const rights: Rights = { ...this._castling };
    for (const color of ["w", "b"] as const)
      for (const side of [K_SIDE, Q_SIDE]) {
        const { king, rook } = squares(this, color, side);
        const p = this._board[rook];
        if (king < 0 || king >> 4 !== HOME[color] >> 4 || p?.type !== "r" || p.color !== color) rights[color] &= ~side;
      }
    setRights(this, rights);
  };

  proto._moves = function (o = {}) {
    if (!this._rooks || !this._castling[this._turn]) return _moves.call(this, o);
    const us = this._turn;
    const them: Color = us === "w" ? "b" : "w";
    // chess.js's own castling would look for the rooks on the a- and h-files: leave it out, add ours.
    const rights = this._castling;
    setRights(this, { ...rights, [us]: 0 });
    const moves = _moves.call(this, o);
    setRights(this, rights);
    const from = this._kings[us];
    const name = FILES[from & 15] + (8 - (from >> 4));
    if ((o.piece && o.piece.toLowerCase() !== "k") || (o.square && o.square.toLowerCase() !== name)) return moves;
    for (const side of [K_SIDE, Q_SIDE]) {
      if (!(rights[us] & side)) continue;
      const { king, rook, kingTo, rookTo } = squares(this, us, side);
      const span = [king, rook, kingTo, rookTo];
      let ok = true;
      for (let s = Math.min(...span); ok && s <= Math.max(...span); s++) if (s !== king && s !== rook && this._board[s]) ok = false;
      for (let s = Math.min(king, kingTo); ok && s <= Math.max(king, kingTo); s++) if (this._attacked(them, s)) ok = false;
      if (!ok) continue;
      const m: Internal = { color: us, from: king, to: rook, piece: "k", flags: side };
      // The rook may have been hiding the king's new square from an attack along the rank.
      this._makeMove(m);
      if (!this._isKingAttacked(us)) moves.push(m);
      this._undoMove();
    }
    return moves;
  };

  proto._makeMove = function (m) {
    if (!this._rooks) return _makeMove.call(this, m);
    if (isCastle(this, m)) {
      const us = this._turn;
      const { king, rook, kingTo, rookTo } = squares(this, us, m.flags & K_SIDE ? K_SIDE : Q_SIDE);
      this._push(m);
      const [k, r] = [this._board[king], this._board[rook]];
      delete this._board[king];
      delete this._board[rook];
      this._board[kingTo] = k;
      this._board[rookTo] = r;
      this._kings[us] = kingTo;
      this._castling = { ...this._castling, [us]: 0 };
      this._epSquare = EMPTY;
      this._halfMoves++;
      if (us === "b") this._moveNumber++;
      this._turn = us === "w" ? "b" : "w";
      this._hash = this._computeHash();
      return;
    }
    const us = this._turn;
    const them: Color = us === "w" ? "b" : "w";
    const rights: Rights = { ...this._castling };
    _makeMove.call(this, m);
    if (!rights.w && !rights.b) return;
    // chess.js watches the corners; here the rooks can be on any file.
    if (m.piece === "k") rights[us] = 0;
    for (const side of [K_SIDE, Q_SIDE]) {
      const file = side === K_SIDE ? "k" : "q";
      const [ours, theirs] = [this._rooks[us][file], this._rooks[them][file]];
      if (ours !== undefined && m.from === HOME[us] + ours) rights[us] &= ~side;
      if (theirs !== undefined && m.to === HOME[them] + theirs) rights[them] &= ~side;
    }
    setRights(this, rights);
  };

  proto._undoMove = function () {
    const last = this._history.at(-1);
    if (!last || !isCastle(this, last.move)) return _undoMove.call(this);
    this._history.pop();
    const us = last.turn;
    this._kings = last.kings;
    const { king, rook, kingTo, rookTo } = squares(this, us, last.move.flags & K_SIDE ? K_SIDE : Q_SIDE);
    const [k, r] = [this._board[kingTo], this._board[rookTo]];
    delete this._board[kingTo];
    delete this._board[rookTo];
    this._board[king] = k;
    this._board[rook] = r;
    this._turn = us;
    this._castling = last.castling;
    this._epSquare = last.epSquare;
    this._halfMoves = last.halfMoves;
    this._moveNumber = last.moveNumber;
    this._hash = this._computeHash();
    return last.move;
  };
}

teach(Chess.prototype as unknown as Inside);
