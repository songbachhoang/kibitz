// Reviews a few games with Stockfish in Node (same depths as the phone) and saves the reviews as test
// fixtures, so the lesson tests run without an engine. Run: npx tsx scripts/make-review-fixtures.mts
//
// With --threats, it keeps the saved reviews as they are and only adds the "what were they
// threatening?" searches for their flagged moves (notes v2), so tests that rely on the saved evals
// don't change.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { evaluatePosition, refreshNotes, reviewGame } from "../src/lib/analysis";
import { parseGame } from "../src/lib/pgn";
import { passTurn } from "../src/lib/tactics";
import type { PositionEval, Review } from "../src/lib/types";
import { Engine, type EngineTransport } from "../src/lib/uci";
import { SAMPLE_GAMES } from "../mobile/lib/sample-game";

const require = createRequire(import.meta.url);

// The app's sample games, under the names the tests use.
const pgnOf = (id: string) => SAMPLE_GAMES.find((g) => g.id === id)!.pgn;
const GAMES: Record<string, string> = {
  hikaru: SAMPLE_GAMES[0].pgn,
  club: pgnOf("sample-club"),
  legal: pgnOf("sample-legal"),
  blackburne: pgnOf("sample-blackburne"),
};

function nodeEngine(): Engine {
  let listener: (line: string) => void = () => {};
  const sf = require("stockfish")("single", (line: string) => listener(line));
  const transport: EngineTransport = {
    send: (cmd) => sf.processCommand(cmd),
    onLine: (cb) => (listener = cb),
    onFail: () => {},
    close: () => sf.terminate(),
  };
  return new Engine(transport, 2, 60_000);
}

// The package hands back the same engine instance on a second load, so one engine serves every game.
const engine = nodeEngine();
const FILE = new URL("../src/lib/__fixtures__/reviews.json", import.meta.url);
if (process.argv.includes("--threats")) {
  const saved = JSON.parse(readFileSync(FILE, "utf8")) as Record<string, { pgn: string; review: Review }>;
  for (const [name, { pgn, review }] of Object.entries(saved)) {
    const { fens } = parseGame(pgn);
    const threats: Record<number, PositionEval> = {};
    for (const m of review.moves.filter((x) => x.cls === "inaccuracy" || x.cls === "mistake" || x.cls === "blunder")) {
      const fen = passTurn(fens[m.ply - 1]);
      if (fen) threats[m.ply] = await evaluatePosition(engine, fen, review.depth);
    }
    review.threats = threats;
    Object.assign(review, refreshNotes({ ...review, notes: 0 }, pgn));
    console.log(`${name}: ${Object.keys(threats).length} threat searches`);
  }
  engine.terminate();
  writeFileSync(FILE, JSON.stringify(saved));
  process.exit(0);
}
const out: Record<string, unknown> = {};
for (const [name, pgn] of Object.entries(GAMES)) {
  const t = Date.now();
  const review = await reviewGame(pgn, engine, 14, () => {}, { recheckDepth: 18 });
  out[name] = { pgn, review };
  console.log(`${name}: ${review.moves.length} plies in ${((Date.now() - t) / 1000).toFixed(1)} s`);
}
engine.terminate();
writeFileSync(FILE, JSON.stringify(out));
