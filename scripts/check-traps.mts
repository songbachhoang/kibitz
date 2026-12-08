// Checks every trap in src/lib/traps.ts with Stockfish 19 in Node, and saves what it found to
// src/lib/traps.verified.json. The trap tests fail if a trap changes without being checked again.
//
// For each trap: the moves are legal; at the mistake, the victim had a clearly better move; each of
// the trapper's moves in the punish (and in the "then" line) is the engine's choice; each reply in the
// punish is the engine's best defence; the suggested better move holds; and the mistake swings the game.
//
// Run: npm run traps                 (every trap; a few minutes each on a busy machine)
//      npm run traps -- legal lasker   (just these, keeping the others' results)
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { Chess } from "chess.js";
import { evaluatePosition, forSide, formatEval, playLine, uciToSan } from "../src/lib/analysis";
import { Engine, type EngineTransport } from "../src/lib/uci";
import { TRAPS, trapKey, type Trap } from "../src/lib/traps";
import type { PositionEval, Side } from "../src/lib/types";

const DEPTH = Number(process.env.DEPTH ?? 20);
/** Win-% points the mistake must cost the victim, and the trapper's chances right after it. */
const MIN_SWING = 20; // the victim's winning chances drop by at least this much
const MIN_TRAPPER_WIN = 75; // and the trapper's are at least this high (about +2.4 pawns)

const require = createRequire(import.meta.url);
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
const engine = nodeEngine();
const evaluate = (fen: string) => evaluatePosition(engine, fen, DEPTH);

const sideOf = (fen: string) => fen.split(" ")[1] as Side;
const show = (e: PositionEval) => formatEval(e);

/** The score of the engine's second line, as a PositionEval-like score. */
const secondScore = (e: PositionEval) => (e.second ? { cp: e.second.cp, mate: e.second.mate } : undefined);

/** True when `uci` is the engine's move from `e`, or its second line and just as good (same mate, or within 3 win-% points). */
function isEngineMove(e: PositionEval, uci: string): boolean {
  if (e.best === uci) return true;
  const s = secondScore(e);
  if (!s || e.second!.move !== uci) return false;
  const mover = sideOf(e.fen);
  if (e.mate !== undefined || s.mate !== undefined) return e.mate === s.mate;
  return Math.abs(forSide(e, mover) - forSide(s, mover)) < 3;
}

/** The engine's second line is as good as its first (same mate, or within 3 win-% points). */
function secondAsGood(e: PositionEval) {
  const s = secondScore(e);
  if (!s) return false;
  if (e.mate !== undefined || s.mate !== undefined) return e.mate === s.mate;
  const mover = sideOf(e.fen);
  return Math.abs(forSide(e, mover) - forSide(s, mover)) < 3;
}

function onlyMove(fen: string) {
  return new Chess(fen).moves().length === 1;
}

type Result = { id: string; ok: boolean; problems: string[]; notes: string[]; verified?: Record<string, unknown> };

async function check(t: Trap): Promise<Result> {
  const problems: string[] = [];
  const notes: string[] = [];
  const c = new Chess();
  const fens = [c.fen()];
  const ucis: string[] = [];
  for (const san of t.moves.split(" ")) {
    try {
      const m = c.move(san);
      ucis.push(m.lan);
      fens.push(c.fen());
    } catch {
      return { id: t.id, ok: false, problems: [`illegal move in the line: ${san}`], notes };
    }
  }
  const before = fens.at(-2)!;
  const afterMistake = fens.at(-1)!;
  const victim = sideOf(before);
  const trapper: Side = victim === "w" ? "b" : "w";

  const eBefore = await evaluate(before);
  const eAfter = await evaluate(afterMistake);
  const winBefore = forSide(eBefore, victim);
  const winAfter = forSide(eAfter, victim);
  const swing = winBefore - winAfter;
  notes.push(
    `mistake ${t.moves.split(" ").at(-1)}: ${show(eBefore)} (best ${uciToSan(before, eBefore.best)}) → ${show(eAfter)}; victim ${winBefore.toFixed(0)}% → ${winAfter.toFixed(0)}% (swing ${swing.toFixed(0)})`,
  );
  if (swing < MIN_SWING) problems.push(`swing only ${swing.toFixed(0)} win-% points`);
  if (100 - winAfter < MIN_TRAPPER_WIN) problems.push(`trapper only at ${(100 - winAfter).toFixed(0)}% after the mistake`);
  if (eBefore.best === ucis.at(-1)) problems.push("the mistake is the engine's own move");

  let insteadAfter: string | undefined;
  try {
    insteadAfter = t.instead ? new Chess(before).move(t.instead).after : undefined;
  } catch {
    problems.push(`"instead" ${t.instead} is illegal`);
  }
  if (t.instead && insteadAfter) {
    const e = await evaluate(insteadAfter);
    const w = forSide(e, victim);
    notes.push(`instead ${t.instead}: ${show(e)} (${w.toFixed(0)}% vs best ${winBefore.toFixed(0)}%)`);
    if (winBefore - w > 5) problems.push(`"instead" ${t.instead} is ${(winBefore - w).toFixed(0)} points worse than ${uciToSan(before, eBefore.best)}`);
  }

  // The punish: the trapper's moves must be the engine's; the replies its best defence.
  const p = new Chess(afterMistake);
  const punishUci: string[] = [];
  let e = eAfter;
  for (const san of t.punish.split(" ")) {
    const fen = p.fen();
    let m;
    try {
      m = p.move(san);
    } catch {
      problems.push(`illegal punish move ${san}`);
      break;
    }
    punishUci.push(m.lan);
    if (fen !== afterMistake) e = await evaluate(fen);
    const mover = sideOf(fen);
    // Any mate is accepted on the board, so a mate in 1 needs no more. Otherwise the board accepts only
    // this move: it must be the engine's, with no second move just as good.
    const mateNow = p.isCheckmate() && isMateIn1(fen, e);
    const good = mover === trapper ? mateNow || e.best === m.lan || onlyMove(fen) : isEngineMove(e, m.lan) || onlyMove(fen);
    const twin = mover === trapper && !mateNow && !onlyMove(fen) && secondAsGood(e);
    notes.push(`${mover === trapper ? "punish" : "reply"} ${san}: engine ${uciToSan(fen, e.best)} ${show(e)}${good ? "" : "  ✗"}${twin ? `  (≈ ${uciToSan(fen, e.second!.move)} ${show({ ...e, ...secondScore(e) } as PositionEval)})` : ""}`);
    if (!good) problems.push(`${mover === trapper ? "punish" : "reply"} ${san} is not the engine's move (${uciToSan(fen, e.best)})`);
    if (twin) problems.push(`punish ${san}: ${uciToSan(fen, e.second!.move)} is just as good, and the board would reject it`);
  }
  if (sideOf(p.fen()) === trapper && !p.isGameOver()) problems.push("the punish should end on the trapper's move");
  const ePunished = p.isCheckmate() ? undefined : await evaluate(p.fen());
  if (ePunished) notes.push(`after the punish: ${show(ePunished)}  engine line: ${playLine(p.fen(), ePunished.pv, 8).map((m) => m.san).join(" ")}`);

  // "Then": what happens if the victim carries on naturally. The trapper's moves must be the engine's,
  // and the trapper must end up winning.
  if (t.then) {
    const q = new Chess(p.fen());
    for (const san of t.then.split(" ")) {
      const fen = q.fen();
      let m;
      try {
        m = q.move(san);
      } catch {
        problems.push(`illegal "then" move ${san}`);
        break;
      }
      if (sideOf(fen) === trapper) {
        const ef = await evaluate(fen);
        const good = isEngineMove(ef, m.lan) || onlyMove(fen) || (q.isCheckmate() && isMateIn1(fen, ef));
        notes.push(`then ${san}: engine ${uciToSan(fen, ef.best)} ${show(ef)}${good ? "" : "  ✗"}`);
        if (!good) problems.push(`"then" ${san} is not the engine's move (${uciToSan(fen, ef.best)})`);
      }
    }
    if (q.isCheckmate()) notes.push("then: ends in mate");
    else {
      const ef = await evaluate(q.fen());
      const w = forSide(ef, trapper);
      notes.push(`then ends at ${show(ef)} (trapper ${w.toFixed(0)}%)`);
      if (w < 85) problems.push(`"then" line ends with the trapper only at ${w.toFixed(0)}%`);
    }
  }

  const score = (x: PositionEval) => (x.mate !== undefined ? { mate: x.mate } : { cp: x.cp });
  return {
    id: t.id,
    ok: problems.length === 0,
    problems,
    notes,
    verified: {
      key: trapKey(t),
      depth: DEPTH,
      before: score(eBefore),
      after: score(eAfter),
      best: uciToSan(before, eBefore.best),
    },
  };
}

/** The engine reports a mate in 1 for the side to move (so any mating move is as good as its own). */
function isMateIn1(fen: string, e: PositionEval) {
  return e.mate !== undefined && Math.abs(e.mate) === 1 && (sideOf(fen) === "w") === e.mate > 0;
}

const only = process.argv.slice(2);
const list: Trap[] = process.env.CANDIDATES
  ? ((await import(process.env.CANDIDATES)).CANDIDATES as unknown as Trap[])
  : TRAPS;
const out: Record<string, unknown> = {};
let failed = 0;
for (const t of list.filter((x) => !only.length || only.includes(x.id))) {
  const r = await check(t);
  console.log(`\n${r.ok ? "PASS" : "FAIL"} ${r.id}`);
  for (const n of r.notes) console.log(`  ${n}`);
  for (const pr of r.problems) console.log(`  ! ${pr}`);
  if (r.ok) out[t.id] = r.verified;
  else failed++;
}
engine.terminate();
if (!process.env.CANDIDATES) {
  // A run on some traps (npm run traps -- legal elephant) updates just those; a full run starts afresh.
  const file = new URL("../src/lib/traps.verified.json", import.meta.url);
  const kept = only.length ? (JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>) : {};
  for (const id of only) delete kept[id];
  const merged = Object.fromEntries(TRAPS.filter((t) => t.id in kept || t.id in out).map((t) => [t.id, out[t.id] ?? kept[t.id]]));
  writeFileSync(file, JSON.stringify(merged, null, 1) + "\n");
}
if (failed) {
  console.log(`\n${failed} trap(s) failed`);
  process.exitCode = 1;
}
