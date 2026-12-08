// Builds the bundled practice puzzles (src/lib/puzzles.generated.json) from the Lichess puzzle
// database (CC0, https://database.lichess.org/#puzzles), read through Hugging Face's dataset API so
// only the rows we need are fetched. Re-run with `npm run puzzles`.
import { Chess } from "chess.js";
import { writeFileSync } from "node:fs";
import { LICHESS_THEMES } from "../src/lib/practice";
import type { Theme } from "../src/lib/positional";

const PER_THEME = 40;
const PAGES = 90;
const API = "https://datasets-server.huggingface.co/filter";
// Club strength, well-rated, played often enough that the rating is settled.
const WHERE = `"Rating">=900 AND "Rating"<=1900 AND "Popularity">=88 AND "NbPlays">=2000 AND "RatingDeviation"<=85`;

type Row = { PuzzleId: string; FEN: string; Moves: string; Rating: number; Themes: string[] };

async function page(offset: number): Promise<{ rows: Row[]; total: number }> {
  const url = `${API}?dataset=Lichess/chess-puzzles&config=default&split=train&where=${encodeURIComponent(WHERE)}&offset=${offset}&length=100`;
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url);
    if (res.ok) {
      const d = (await res.json()) as { rows: { row: Row }[]; num_rows_total: number };
      return { rows: d.rows.map((r) => r.row), total: d.num_rows_total };
    }
    if (attempt === 4) throw new Error(`${res.status} at offset ${offset}`);
    await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
  }
}

// The board always promotes to a queen, so a line where you must underpromote can't be solved.
const underpromotes = (moves: string[]) => moves.some((m, i) => i % 2 === 1 && m.length === 5 && m[4] !== "q");

function legal(fen: string, moves: string[]) {
  try {
    const c = new Chess(fen);
    for (const m of moves) c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
    return true;
  } catch {
    return false;
  }
}

const first = await page(0);
const step = Math.floor(first.total / PAGES);
const rows: Row[] = [...first.rows];
for (let i = 1; i < PAGES; i++) {
  rows.push(...(await page(i * step)).rows);
  process.stdout.write(`\r${i + 1}/${PAGES} pages, ${rows.length} puzzles`);
}
console.log();

// Rarest themes pick first, so each puzzle lands in one theme and the rare ones aren't starved.
const pools = new Map<Theme, Row[]>();
for (const [theme, tags] of Object.entries(LICHESS_THEMES) as [Theme, string[]][])
  pools.set(theme, rows.filter((r) => r.Themes.some((t) => tags.includes(t))));
const order = [...pools].sort((a, b) => a[1].length - b[1].length).map(([t]) => t);

const used = new Set<string>();
const ALL_TAGS = new Set(Object.values(LICHESS_THEMES).flat());
const puzzles: { id: string; fen: string; moves: string; rating: number; theme: Theme; tags: string[] }[] = [];
for (const theme of order) {
  // Short lines (at most three moves to find), spread across the rating range.
  const pool = pools
    .get(theme)!
    .filter((r) => !used.has(r.PuzzleId) && r.Moves.split(" ").length <= 6 && !underpromotes(r.Moves.split(" ")) && legal(r.FEN, r.Moves.split(" ")))
    .sort((a, b) => a.Rating - b.Rating);
  const take = pool.length <= PER_THEME ? pool : Array.from({ length: PER_THEME }, (_, i) => pool[Math.floor((i * pool.length) / PER_THEME)]);
  for (const r of take) {
    used.add(r.PuzzleId);
    puzzles.push({ id: r.PuzzleId, fen: r.FEN, moves: r.Moves, rating: r.Rating, theme, tags: r.Themes.filter((t) => ALL_TAGS.has(t)) });
  }
  console.log(`${theme.padEnd(14)} ${take.length} (of ${pools.get(theme)!.length})`);
}

writeFileSync(
  new URL("../src/lib/puzzles.generated.json", import.meta.url),
  JSON.stringify({ source: "Lichess puzzle database, CC0 (database.lichess.org)", puzzles }) + "\n"
);
console.log(`wrote ${puzzles.length} puzzles`);
