// Plays the bots (src/lib/bots.ts) against each other, to see how far apart they really are.
// 400 rating points are a 91% score, 300 are 85%.
//
// Run: npm run bot-match                 (each bot against the next one up, 40 games a pair)
//      npm run bot-match -- 1200 sf1320  (one pair; "sf1320" is Stockfish itself at that rating)
//      GAMES=100 AT_ONCE=8 npm run bot-match
import { fork, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createInterface } from "node:readline";
import { Chess } from "chess.js";
import { BOTS, botMove, getBot, type Bot } from "../src/lib/bots";
import { START_FEN } from "../src/lib/openings";
import { Engine } from "../src/lib/uci";

const GAMES = Number(process.env.GAMES ?? 40);
const AT_ONCE = Number(process.env.AT_ONCE ?? 8);
const path = process.env.STOCKFISH ?? ["/opt/homebrew/bin/stockfish", "/usr/games/stockfish", "/usr/bin/stockfish"].find((p) => existsSync(p));
if (!path) throw new Error("Needs a native Stockfish: set STOCKFISH=/path/to/stockfish");

function newEngine() {
  const p = spawn(path!);
  const lines = createInterface({ input: p.stdout });
  return new Engine({ send: (c) => void p.stdin.write(c + "\n"), onLine: (cb) => void lines.on("line", cb), onFail: () => {}, close: () => void p.kill() }, 1, 60_000);
}
const player = (id: string): Bot => {
  const sf = /^sf(\d+)$/.exec(id);
  if (sf) return { ...BOTS[3], id, name: `Stockfish ${sf[1]}`, rating: Number(sf[1]), how: { elo: Number(sf[1]) } };
  const [name, depth, spread] = id.split(":");
  const b = getBot(name);
  if (!b) throw new Error(`No bot "${id}"`);
  return depth ? { ...b, id, how: { depth: Number(depth), spread: Number(spread) } } : b;
};

/** 1, ½ or 0 for `a`. Adjudicated by the engine after 80 moves each. */
async function game(e: Engine, a: Bot, b: Bot, aWhite: boolean) {
  const c = new Chess();
  const moves: string[] = [];
  while (!c.isGameOver() && moves.length < 160) {
    const m = await botMove(e, (c.turn() === "w") === aWhite ? a : b, { start: START_FEN, moves, board: c });
    if (!m) break;
    c.move(m);
    moves.push(m);
  }
  if (c.isCheckmate()) return (c.turn() === "b") === aWhite ? 1 : 0;
  if (c.isGameOver()) return 0.5;
  const l = (await e.analyse(c.fen(), 14, 500)).lines[0];
  const white = (l.mate !== undefined ? Math.sign(l.mate) * 1000 : (l.cp ?? 0)) * (c.turn() === "w" ? 1 : -1);
  return Math.abs(white) < 200 ? 0.5 : white > 0 === aWhite ? 1 : 0;
}

/** Plays the games in AT_ONCE processes (each with its own engine): the chess rules are the slow part. */
async function match(a: Bot, b: Bot) {
  const share = (i: number) => Math.floor((GAMES + i) / AT_ONCE);
  const scores = (
    await Promise.all(
      Array.from({ length: AT_ONCE }, (_, i) =>
        new Promise<number[]>((resolve, reject) => {
          const got: number[] = [];
          fork(process.argv[1], [a.id, b.id], { env: { ...process.env, WORKER: String(share(i)), FIRST: String(i % 2) } })
            .on("message", (m) => got.push(m as number))
            .on("exit", (code) => (code ? reject(new Error(`a worker stopped with ${code}`)) : resolve(got)));
        }),
      ),
    )
  ).flat();
  const s = scores.reduce((x, y) => x + y, 0) / scores.length;
  const gap = s <= 0 ? "-700 or more" : s >= 1 ? "+700 or more" : Math.round(-400 * Math.log10(1 / s - 1));
  console.log(`${a.name} [${a.id}] vs ${b.name} [${b.id}]: ${(100 * s).toFixed(0)}% of ${scores.length}, a gap of ${gap} (asked for ${(a.rating ?? 0) - (b.rating ?? 0)})`);
}

const ids = process.argv.slice(2);
const pairs = ids.length ? Array.from({ length: ids.length >> 1 }, (_, i) => [player(ids[2 * i]), player(ids[2 * i + 1])]) : [["400", "800"], ["800", "1200"], ["1200", "sf1320"], ["1200", "1500"]].map(([x, y]) => [player(x), player(y)]);
if (process.env.WORKER) {
  const e = newEngine();
  for (let i = 0; i < Number(process.env.WORKER); i++) process.send!(await game(e, ...pairs[0] as [Bot, Bot], (i + Number(process.env.FIRST)) % 2 === 0));
  e.terminate();
} else for (const [a, b] of pairs) await match(a, b);
process.exit(0);
