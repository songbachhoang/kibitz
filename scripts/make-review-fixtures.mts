// Reviews a few games with Stockfish in Node (same depths as the phone) and saves the reviews as test
// fixtures, so the lesson tests run without an engine. Run: npx tsx scripts/make-review-fixtures.mts
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { reviewGame } from "../src/lib/analysis";
import { Engine, type EngineTransport } from "../src/lib/uci";
import { SAMPLE_GAME } from "../mobile/lib/sample-game";

const require = createRequire(import.meta.url);

const GAMES: Record<string, string> = {
  hikaru: SAMPLE_GAME.pgn,
  // A club-level game: a pawn storm against a castled king, and a loose piece.
  club: `[White "White"] [Black "Black"] [Result "0-1"]
1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. d3 Nf6 5. Nc3 d6 6. Bg5 h6 7. Bh4 g5 8. Bg3 Bg4 9. h3 Bxf3 10. Qxf3 Nd4 11. Qd1 Qe7 12. O-O h5 13. Nd5 Nxd5 14. Bxd5 h4 15. Bh2 g4 16. hxg4 h3 17. c3 hxg2 18. Kxg2 Rxh2+ 19. Kxh2 Qh4+ 20. Kg2 Qxg4+ 21. Kh1 Qh3+ 22. Kg1 Nf3+ 23. Qxf3 Qxf3 0-1`,
  legal: `[White "White"] [Black "Black"] [Result "1-0"]
1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 4. Nc3 g6 5. Nxe5 Bxd1 6. Bxf7+ Ke7 7. Nd5# 1-0`,
  blackburne: `[White "White"] [Black "Black"] [Result "0-1"]
1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3# 0-1`,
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
