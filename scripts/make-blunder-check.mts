// Makes the starter set for Blunder check (src/lib/blunder-check.generated.json) from the bundled Lichess
// puzzles (CC0). Each puzzle starts with a real blunder and shows how it's punished; Stockfish (depth 18)
// finds the move that was safe, and the note comes from its lines, as in a review.
// Run: npx tsx scripts/make-blunder-check.mts            (about 15 minutes)
//  or in parts at once: … make-blunder-check.mts 0 4 a.json & … 1 4 b.json & …, then … join a.json b.json …
// A part keeps the engine's lines, so after a change to the rules in blunder-check.ts only the join is needed.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { buildMoves, evaluatePosition, playLine } from "../src/lib/analysis";
import { checksFrom, type Check } from "../src/lib/blunder-check";
import { passTurn } from "../src/lib/tactics";
import type { PositionEval } from "../src/lib/types";
import { Engine, type EngineTransport } from "../src/lib/uci";

const DEPTH = 18;
const SIZE = 240;
/** At least this many where it's lost on the next move, for players just starting. */
const SIZE_NOW = 90;
type Raw = { id: string; fen: string; moves: string; rating: number };
type Searched = Pick<Raw, "id" | "fen" | "moves" | "rating"> & { evals: PositionEval[]; threat?: PositionEval };
const blunder = (p: Pick<Raw, "fen" | "moves">) => playLine(p.fen, [p.moves.split(" ")[0]], 1)[0];
const bank = (f: string) => (JSON.parse(readFileSync(new URL(`../src/lib/${f}`, import.meta.url), "utf8")) as { puzzles: Raw[] }).puzzles;

async function make(part: number, of: number): Promise<Searched[]> {
  const seen = new Set<string>();
  const puzzles = [...bank("easy-puzzles.generated.json"), ...bank("puzzles.generated.json")].filter((p) => !seen.has(p.id) && seen.add(p.id));
  const require = createRequire(import.meta.url);
  let listener: (line: string) => void = () => {};
  const sf = require("stockfish")("single", (line: string) => listener(line));
  const transport: EngineTransport = { send: (c) => sf.processCommand(c), onLine: (cb) => (listener = cb), onFail: () => {}, close: () => sf.terminate() };
  const engine = new Engine(transport, 2, 60_000);
  const out: Searched[] = [];
  for (const [i, p] of puzzles.entries()) {
    if (i % of !== part) continue;
    const evals = [await evaluatePosition(engine, p.fen, DEPTH), await evaluatePosition(engine, blunder(p).after, DEPTH)];
    const pass = passTurn(p.fen);
    out.push({ id: p.id, fen: p.fen, moves: p.moves, rating: p.rating, evals, threat: pass ? await evaluatePosition(engine, pass, 12) : undefined });
  }
  engine.terminate();
  return out;
}

const checksOf = ({ evals, threat, ...p }: Searched): Check[] =>
  checksFrom({ moves: buildMoves([blunder(p)], evals, 0, threat && { 1: threat }), evals }, p.id).map((c) => ({ ...c, rating: p.rating }));

/** An even spread over the ratings: enough that end at once, the rest from what's left. Easy to hard, kinds mixed. */
function pick(all: Check[]): Check[] {
  const sorted = [...all].sort((a, b) => a.rating! - b.rating! || a.id.localeCompare(b.id));
  const spread = (xs: Check[], n: number) => (xs.length <= n ? xs : Array.from({ length: n }, (_, i) => xs[Math.floor((i * xs.length) / n)]));
  const now = spread(sorted.filter((c) => c.now), SIZE_NOW);
  const rest = spread(sorted.filter((c) => !now.includes(c)), SIZE - now.length);
  return mix([now, rest].flatMap((g) => [g.filter(mates), g.filter((c) => !mates(c))]));
}

const mates = (c: Check) => /mate/.test(c.why);
/** Takes from every group evenly, so mates and lost pieces come mixed, each from easy to hard. */
const mix = (groups: Check[][]) =>
  groups
    .flatMap((g) => g.map((c, i) => ({ c, at: (i + 0.5) / g.length })))
    .sort((a, b) => a.at - b.at)
    .map(({ c }) => c);

const [a = "0", b = "1", file] = process.argv.slice(2);
const found = a === "join" ? process.argv.slice(3).flatMap((f) => JSON.parse(readFileSync(f, "utf8")) as Searched[]) : await make(Number(a), Number(b));
if (file && a !== "join") writeFileSync(file, JSON.stringify(found));
else {
  const checks = found.flatMap(checksOf);
  const set = pick(checks);
  writeFileSync(new URL("../src/lib/blunder-check.generated.json", import.meta.url), `[\n${set.map((c) => JSON.stringify(c)).join(",\n")}\n]\n`);
  console.log(`${checks.length} of ${found.length} fit, ${set.length} kept, ${set.filter((c) => c.now).length} lost on the next move`);
}
process.exit(0);
