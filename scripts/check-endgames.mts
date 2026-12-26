// Checks every endgame in the school with Stockfish 19 in Node, judged exactly as the phone judges:
//   1. the start position is legal and you are the side to move;
//   2. at CONFIRM_DEPTH, the start is won (win goals) or drawn (hold goals) for you;
//   3. played out with best moves on both sides, it ends in success;
//   4. its tempting mistake, then best moves on both sides, ends in failure;
//   5. up to seven pieces, Lichess's endgame tables (exact results) agree about the start and the mistake.
// Run: npm run endgames            (all)   npm run endgames -- lucena philidor   (some)
import { createRequire } from "node:module";
import { Chess } from "chess.js";
import { afterReply, afterYourMove, CONFIRM_DEPTH, ENDGAMES, forUser, outlook, PLAY_DEPTH, userSide, type Endgame, type Verdict } from "../src/lib/endgames";
import { Engine, type EngineTransport } from "../src/lib/uci";

const require = createRequire(import.meta.url);
// The engine module switches the global fetch off when it loads, so keep it from before.
const { fetch } = globalThis;

function nodeEngine(): Engine {
  let listener: (line: string) => void = () => {};
  const sf = require("stockfish")("single", (line: string) => listener(line));
  const transport: EngineTransport = {
    send: (cmd) => sf.processCommand(cmd),
    onLine: (cb) => (listener = cb),
    onFail: () => {},
    close: () => sf.terminate(),
  };
  return new Engine(transport, 1, 60_000);
}

const engine = nodeEngine();
const MAX_USER_MOVES = 60;

/** Best moves on both sides from `chess` (you to move), until the judge calls it. */
async function playOut(e: Endgame, chess: Chess, firstMove?: string): Promise<{ verdict: Verdict; moves: string[] }> {
  const moves: string[] = [];
  for (let n = 1; n <= MAX_USER_MOVES; n++) {
    const uci = n === 1 && firstMove ? firstMove : (await engine.analyse(chess.fen(), PLAY_DEPTH)).best!;
    const m = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] ?? "q" });
    moves.push(m.san);
    const turn = await afterYourMove(e, chess, engine, { promoted: !!m.promotion, userMoves: n });
    if (turn.verdict.state !== "playing") return { verdict: turn.verdict, moves };
    const r = chess.move({ from: turn.reply!.slice(0, 2), to: turn.reply!.slice(2, 4), promotion: turn.reply![4] ?? "q" });
    moves.push(r.san);
    const v = afterReply(e, chess, n);
    if (v.state !== "playing") return { verdict: v, moves };
  }
  return { verdict: { state: "playing" }, moves };
}

/** The exact result for the side to move, from Lichess's endgame tables: only the position is sent. */
async function tableResult(fen: string): Promise<"winning" | "drawn" | "losing"> {
  for (let attempt = 1; ; attempt++) {
    const r = await fetch(`https://tablebase.lichess.ovh/standard?fen=${fen.replaceAll(" ", "_")}`, { headers: { "user-agent": "chess-endgame-checker" } });
    if (r.ok) {
      const { category } = (await r.json()) as { category: string };
      return category === "win" ? "winning" : category === "loss" ? "losing" : "drawn"; // cursed wins are draws by the fifty-move rule
    }
    if (r.status !== 429 || attempt === 3) throw new Error(`endgame tables answered ${r.status}`);
    await new Promise((done) => setTimeout(done, 20_000));
  }
}
const pieceCount = (fen: string) => fen.split(" ")[0].replace(/[^a-z]/gi, "").length;

const only = process.argv.slice(2);
const list = only.length ? ENDGAMES.filter((e) => only.includes(e.id)) : ENDGAMES;
let failures = 0;
const fail = (e: Endgame, msg: string) => {
  failures++;
  console.log(`  ✗ ${e.id}: ${msg}`);
};

for (const e of list) {
  const t = Date.now();
  const user = userSide(e);
  console.log(`${e.id} (${e.goal}, ${user === "w" ? "White" : "Black"})`);
  try {
    new Chess(e.start);
  } catch (err) {
    fail(e, `illegal start: ${(err as Error).message}`);
    continue;
  }

  const r = await engine.analyse(e.start, CONFIRM_DEPTH);
  const start = forUser(r.lines[0], user, user);
  const want = e.goal === "win" ? "winning" : "drawn";
  if (outlook(start, e.winCp) !== want) fail(e, `start is ${outlook(start, e.winCp)} (${JSON.stringify(start)}), expected ${want}`);
  else console.log(`  start: ${want} ${JSON.stringify(start)}`);

  const best = await playOut(e, new Chess(e.start));
  if (best.verdict.state !== "success") fail(e, `best play ends ${best.verdict.state}: ${"reason" in best.verdict ? best.verdict.reason : ""} after ${best.moves.join(" ")}`);
  else console.log(`  best play: success in ${Math.ceil(best.moves.length / 2)} moves: ${best.verdict.reason}\n    ${best.moves.join(" ")}`);

  if (e.mistake) {
    const bad = await playOut(e, new Chess(e.start), e.mistake);
    if (bad.verdict.state !== "failed") fail(e, `mistake ${e.mistake} ends ${bad.verdict.state} after ${bad.moves.join(" ")}`);
    else console.log(`  mistake ${bad.moves[0]}: failed after ${Math.ceil(bad.moves.length / 2)} moves: ${bad.verdict.reason}`);
  }
  if (pieceCount(e.start) <= 7) {
    try {
      const exact = await tableResult(e.start);
      if (exact !== want) fail(e, `the endgame tables say the start is ${exact}, expected ${want}`);
      if (e.mistake) {
        const c = new Chess(e.start);
        c.move({ from: e.mistake.slice(0, 2), to: e.mistake.slice(2, 4), promotion: "q" });
        const theirs = await tableResult(c.fen());
        const kept = e.goal === "win" ? theirs === "losing" : theirs !== "winning";
        if (kept) fail(e, `the endgame tables say ${e.mistake} doesn't throw the result away`);
      }
      console.log("  endgame tables: agree");
    } catch (err) {
      fail(e, `not checked against the endgame tables: ${(err as Error).message}`);
    }
  }
  console.log(`  (${((Date.now() - t) / 1000).toFixed(1)} s)`);
}

engine.terminate();
console.log(failures ? `\n${failures} problem(s)` : `\nAll ${list.length} endgames check out.`);
process.exit(failures ? 1 : 0);
