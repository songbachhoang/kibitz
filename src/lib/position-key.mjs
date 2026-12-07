// A short, stable key for a chess position: FNV-1a (32-bit) of the FEN's placement, side to move and
// castling rights, in base 36. Shared by the opening-table build script and the app, so it's plain JS.

/** @param {string} fen @returns {string} */
export function positionKey(fen) {
  const s = fen.split(" ").slice(0, 3).join(" ");
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}
