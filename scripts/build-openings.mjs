// Builds src/lib/openings.generated.json from Lichess's opening list (CC0-1.0):
// https://github.com/lichess-org/chess-openings — download a.tsv … e.tsv into a folder, then
//   node scripts/build-openings.mjs <folder>
// Every position along every named line counts as "book"; positions that end a named line also get
// its ECO code and name. Positions are stored as a 32-bit hash of the FEN's first three fields
// (placement, side to move, castling), so the table stays small enough to ship in the app.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Chess } from "chess.js";
import { positionKey } from "../src/lib/position-key.mjs";

const dir = process.argv[2];
if (!dir) throw new Error("usage: node scripts/build-openings.mjs <folder with a.tsv … e.tsv>");

const names = {};
const book = new Set();
for (const f of ["a", "b", "c", "d", "e"]) {
  const rows = readFileSync(join(dir, `${f}.tsv`), "utf8").trim().split("\n").slice(1);
  for (const row of rows) {
    const [eco, name, pgn] = row.split("\t");
    const c = new Chess();
    c.loadPgn(pgn);
    const replay = new Chess();
    for (const m of c.history()) {
      replay.move(m);
      book.add(positionKey(replay.fen()));
    }
    names[positionKey(replay.fen())] = `${eco} ${name}`;
  }
}
const onlyBook = [...book].filter((k) => !(k in names));
const out = join(dirname(fileURLToPath(import.meta.url)), "../src/lib/openings.generated.json");
writeFileSync(out, JSON.stringify({ source: "lichess-org/chess-openings (CC0-1.0)", names, book: onlyBook }));
console.log(`${Object.keys(names).length} named positions, ${onlyBook.length} more book positions → ${out}`);
