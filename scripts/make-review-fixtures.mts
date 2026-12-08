// Reviews a few games with Stockfish in Node (same depths as the phone) and saves the reviews as test
// fixtures, so the lesson tests run without an engine. Run: npx tsx scripts/make-review-fixtures.mts
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { reviewGame } from "../src/lib/analysis";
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
const out: Record<string, unknown> = {};
for (const [name, pgn] of Object.entries(GAMES)) {
  const t = Date.now();
  const review = await reviewGame(pgn, engine, 14, () => {}, { recheckDepth: 18 });
  out[name] = { pgn, review };
  console.log(`${name}: ${review.moves.length} plies in ${((Date.now() - t) / 1000).toFixed(1)} s`);
}
engine.terminate();
writeFileSync(new URL("../src/lib/__fixtures__/reviews.json", import.meta.url), JSON.stringify(out));
