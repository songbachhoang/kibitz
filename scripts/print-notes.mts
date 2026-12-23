// Reviews real club games with Stockfish in Node (the phone's settings) and writes every note on a
// flagged move beside the engine lines it was built from, for a person to check the notes against.
// Run: npx tsx scripts/print-notes.mts  (writes docs/notes-sample.md, about 10 minutes)
//
// The games (scripts/notes-games.json) are 20 rated rapid games from a public ≤1700 Lichess arena,
// players 1200–1700, with the players' names left out.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { CLASS_LABEL, playLine, reviewGame } from "../src/lib/analysis";
import { formatLine } from "../src/lib/explain";
import { parseGame } from "../src/lib/pgn";
import { Engine, type EngineTransport } from "../src/lib/uci";

const require = createRequire(import.meta.url);
type Game = { white: number; black: number; opening: string; result: string; pgn: string };
const games = JSON.parse(readFileSync(new URL("./notes-games.json", import.meta.url), "utf8")) as Game[];

let listener: (line: string) => void = () => {};
const sf = require("stockfish")("single", (line: string) => listener(line));
const transport: EngineTransport = { send: (c) => sf.processCommand(c), onLine: (cb) => (listener = cb), onFail: () => {}, close: () => sf.terminate() };
const engine = new Engine(transport, 2, 60_000);

const out: string[] = [
  "# Move notes on 20 club games",
  "",
  "Every inaccuracy, mistake and blunder in 20 rated rapid games between 1200–1700 players (a public",
  "Lichess arena, names left out), reviewed with the phone's settings. Under each note: the engine",
  "line after the move played, and the engine's line from the position before it. Made by",
  "`npx tsx scripts/print-notes.mts`.",
  "",
];
let n = 0;
for (const [i, g] of games.entries()) {
  const t = Date.now();
  const review = await reviewGame(g.pgn, engine, 14, () => {}, { recheckDepth: 18 });
  const { moves } = parseGame(g.pgn);
  out.push(`## Game ${i + 1}: ${g.opening} (White ${g.white}, Black ${g.black})`, "");
  for (const m of review.moves) {
    if (m.cls !== "inaccuracy" && m.cls !== "mistake" && m.cls !== "blunder") continue;
    n++;
    const before = review.evals[m.ply - 1];
    const after = review.evals[m.ply];
    const played = formatLine([moves[m.ply - 1], ...playLine(after.fen, after.pv, 8)]);
    const best = formatLine(playLine(before.fen, before.pv, 8));
    out.push(
      `**${formatLine([moves[m.ply - 1]])}** · ${CLASS_LABEL[m.cls]} · ${Math.round(m.winBefore)}% → ${Math.round(m.winAfter)}%`,
      "",
      `> ${m.explanation}`,
      "",
      `After the move: ${played}  `,
      `Stockfish's line: ${best}`,
      "",
    );
  }
  console.log(`game ${i + 1}: ${review.moves.length} plies in ${((Date.now() - t) / 1000).toFixed(0)} s`);
}
out.splice(7, 0, `${n} notes in all.`, "");
engine.terminate();
writeFileSync(new URL("../docs/notes-sample.md", import.meta.url), out.join("\n"));
