// Builds the beginners' puzzle sets (src/lib/easy-puzzles.generated.json) from the Lichess puzzle
// database (CC0, https://database.lichess.org/#puzzles), read through Hugging Face's dataset API like
// scripts/make-puzzles.mts. Ratings 400–900: easier than every practice theme (those start at 900).
// Re-run with `npm run easy-puzzles`.
import { Chess } from "chess.js";
import { writeFileSync } from "node:fs";
import { EASY_SETS, type EasySet } from "../src/lib/easy-sets";

const PER_SET = 40;
const PAGES = 80;
const API = "https://datasets-server.huggingface.co/filter";
// Well-rated and played often enough that the rating is settled.
const WHERE = `"Rating">=400 AND "Rating"<=900 AND "Popularity">=85 AND "NbPlays">=1000 AND "RatingDeviation"<=90`;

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

// What each set takes: its Lichess tag and the line length (setup move + moves to find and replies).
const RULES: Record<EasySet, { tag: string; plies: number }> = {
  "mate-in-1": { tag: "mateIn1", plies: 2 },
  "free-piece": { tag: "hangingPiece", plies: 2 },
  "mate-in-2": { tag: "mateIn2", plies: 4 },
};

const first = await page(0);
const step = Math.floor(first.total / PAGES);
const rows: Row[] = [...first.rows];
for (let i = 1; i < PAGES; i++) {
  rows.push(...(await page(i * step)).rows);
  process.stdout.write(`\r${i + 1}/${PAGES} pages, ${rows.length} puzzles`);
}
console.log();

const used = new Set<string>();
const puzzles: { id: string; fen: string; moves: string; rating: number; set: EasySet }[] = [];
for (const set of Object.keys(EASY_SETS) as EasySet[]) {
  const { tag, plies } = RULES[set];
  const pool = rows
    .filter((r) => !used.has(r.PuzzleId) && r.Themes.includes(tag) && r.Moves.split(" ").length === plies)
    .filter((r) => !underpromotes(r.Moves.split(" ")) && legal(r.FEN, r.Moves.split(" ")))
    .sort((a, b) => a.Rating - b.Rating);
  const take = pool.length <= PER_SET ? pool : Array.from({ length: PER_SET }, (_, i) => pool[Math.floor((i * pool.length) / PER_SET)]);
  for (const r of take) {
    used.add(r.PuzzleId);
    puzzles.push({ id: r.PuzzleId, fen: r.FEN, moves: r.Moves, rating: r.Rating, set });
  }
  console.log(`${set.padEnd(11)} ${take.length} (of ${pool.length})`);
}

writeFileSync(
  new URL("../src/lib/easy-puzzles.generated.json", import.meta.url),
  JSON.stringify({ source: "Lichess puzzle database, CC0 (database.lichess.org)", puzzles }) + "\n"
);
console.log(`wrote ${puzzles.length} puzzles`);
