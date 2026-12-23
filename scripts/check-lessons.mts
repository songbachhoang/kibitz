// Checks the opening lessons in src/lib/opening-lessons with Stockfish, and saves what it checked to
// src/lib/opening-lessons/verified.json. The tests fail if a lesson's moves change without a new check.
//
// For each lesson: every move is legal; your moves in the branches hold up; the opponent's moves are
// sensible, or marked "mistake" and really one; you end each branch in a playable position; and the
// move to find in the famous game is the engine's. With --sources, the game's moves are also compared
// with the two pages it names.
//
// Run: npm run lessons                              (every lesson, and saves)
//      npm run lessons -- italian french            (just these; prints, saves nothing)
//      npm run lessons -- italian --sources         (and its game against its sources)
// STOCKFISH=/path/to/stockfish uses a native engine, several times faster than the bundled one.
import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createInterface } from "node:readline";
import { Chess } from "chess.js";
import { evaluatePosition, forSide, formatEval, uciToSan } from "../src/lib/analysis";
import { branchLine, gameLine, learnLine, lessonKey, type LineMove } from "../src/lib/opening-lesson";
import type { OpeningLesson } from "../src/lib/opening-lessons/types";
import { getOpening, OPENINGS } from "../src/lib/opening-plans";
import { isBook } from "../src/lib/openings";
import { positionKey } from "../src/lib/position-key.mjs";
import { Engine, type EngineTransport } from "../src/lib/uci";

const DEPTH = Number(process.env.DEPTH ?? 18);
/** Winning chances (0–100): your moves may lose this much, the opponent's this much, a mistake at least this. */
const YOURS = 5;
const THEIRS = 8;
const MISTAKE = 4;
/** What you must have left at the end of a branch (about -1.3 pawns). */
const END = 38;

const args = process.argv.slice(2);
const withSources = args.includes("--sources");
const only = args.filter((a) => !a.startsWith("--"));

function newEngine(): Engine {
  const native = process.env.STOCKFISH ?? ["/opt/homebrew/bin/stockfish", "/usr/games/stockfish", "/usr/bin/stockfish"].find((p) => existsSync(p));
  if (native) {
    const p = spawn(native);
    const lines = createInterface({ input: p.stdout });
    const transport: EngineTransport = {
      send: (cmd) => void p.stdin.write(cmd + "\n"),
      onLine: (cb) => void lines.on("line", cb),
      onFail: () => {},
      close: () => void p.kill(),
    };
    return new Engine(transport, 2, 60_000);
  }
  let listener: (line: string) => void = () => {};
  const sf = createRequire(import.meta.url)("stockfish")("single", (line: string) => listener(line));
  return new Engine({ send: (cmd) => sf.processCommand(cmd), onLine: (cb) => (listener = cb), onFail: () => {}, close: () => sf.terminate() }, 2, 60_000);
}
/** Lessons checked at the same time, each with its own engine. */
const AT_ONCE = Number(process.env.AT_ONCE ?? 4);

const bare = (san: string) => san.replace(/[+#?!]/g, "").replace(/0-0-0/g, "O-O-O").replace(/0-0/g, "O-O");
/** Every move written in a text, in order, without numbers and signs. */
function movesIn(text: string) {
  const out: string[] = [];
  for (const raw of text.split(/[\s,;:'"*|\[\]{}()<>]+/)) {
    const t = bare(raw.replace(/^\d+\s*(\.+|…)/, "").replace(/^(\.+|…)/, "").replace(/[.,;:]+$/, ""));
    if (/^([KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](=?[QRBN])?|O-O(-O)?)$/.test(t)) out.push(t);
  }
  return out;
}
/** The longest run of the game's first moves found in order, side by side, in a list of moves. */
function runOf(game: string[], page: string[]) {
  let best = 0;
  for (let i = 0; i < page.length; i++) {
    let k = 0;
    while (k < game.length && page[i + k] === game[k]) k++;
    best = Math.max(best, k);
  }
  return best;
}
async function sourceRun(url: string, game: string[]) {
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; lesson-check)" }, signal: AbortSignal.timeout(25_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = (await res.text())
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/gi, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&hellip;|&#8230;/g, "…");
  const noTemplates = text.replace(/\{\{chesspunc\|[^}]*\}\}/gi, "").replace(/\{\{[^{}]*\}\}/g, " ");
  const noTags = noTemplates.replace(/<[^>]+>/g, " ");
  // A PGN's comments and side lines, innermost first; and the bold moves of an annotated game.
  let main = noTags.replace(/\{[^}]*\}/g, " ");
  for (let i = 0; i < 6; i++) main = main.replace(/\([^()]*\)/g, " ");
  const bold = [...noTemplates.matchAll(/'''(.+?)'''|<(b|strong)[^>]*>([\s\S]*?)<\/\2>/g)].map((m) => m[1] ?? m[3]).join(" ").replace(/<[^>]+>/g, " ");
  return Math.max(runOf(game, movesIn(noTags)), runOf(game, movesIn(main)), runOf(game, movesIn(bold)));
}

async function check(l: OpeningLesson, engine: Engine) {
  const evaluate = (fen: string) => evaluatePosition(engine, fen, DEPTH);
  const problems: string[] = [];
  const notes: string[] = [];
  const opening = getOpening(l.id);
  if (!opening) return { problems: ["no such opening in opening-plans.ts"], notes };
  let learn: LineMove[];
  try {
    learn = learnLine(l);
  } catch (e) {
    return { problems: [`learn: ${(e as Error).message}`], notes };
  }
  if (!l.learn.map(([s]) => bare(s)).join(" ").startsWith(opening.moves.split(" ").map(bare).join(" "))) problems.push(`learn must start with the opening's moves: ${opening.moves}`);
  if (learn.at(-1)!.color !== l.side) problems.push("learn must end on your move");
  if (l.branches.length < 3 || l.branches.length > 4) problems.push("3 or 4 branches, please");
  if (new Set(l.branches.map((b) => b.id)).size !== l.branches.length) problems.push("two branches share an id");

  const words = (where: string, text: string, max: number) => {
    if (text.length > max) problems.push(`${where}: ${text.length} characters, at most ${max}: "${text}"`);
    if (/[—–]/.test(text)) problems.push(`${where}: no dashes in notes: "${text}"`);
    if (/\.\.\./.test(text)) problems.push(`${where}: write … not ...: "${text}"`);
    if (/\bcenter\b/i.test(text)) problems.push(`${where}: "centre"`);
  };
  for (const m of learn) words(m.label, m.note ?? "", 130);
  words("learned", l.learned, 200);
  words("otherwise", l.otherwise, 200);

  for (const b of l.branches) {
    let line: LineMove[];
    try {
      line = branchLine(l, b);
    } catch (e) {
      problems.push(`${b.id}: ${(e as Error).message}`);
      continue;
    }
    words(`${b.id} hint`, b.hint, 90);
    words(`${b.id} goal`, b.goal, 220);
    const mine = line.filter((m) => m.color === l.side).length;
    if (mine < 3 || mine > 5) problems.push(`${b.id}: ${mine} moves of yours; 3 to 5, please`);
    if (line.at(-1)!.color !== l.side) problems.push(`${b.id}: must end on your move`);
    if (!isBook(line[0].after)) notes.push(`${b.id}: ${line[0].label} isn't in the opening book`);
    const evals = await Promise.all([line[0].before, ...line.map((m) => m.after)].map(evaluate));
    line.forEach((m, i) => {
      words(`${b.id} ${m.label}`, m.note ?? "", 130);
      const loss = forSide(evals[i], m.color) - forSide(evals[i + 1], m.color);
      const say = `${b.id} ${m.label}: ${formatEval(evals[i + 1])}, loses ${Math.max(0, loss).toFixed(1)} (engine ${uciToSan(m.before, evals[i].best)})`;
      notes.push(say);
      if (m.color === l.side) {
        if (m.mistake) problems.push(`${say}: only the opponent's moves can be marked a mistake`);
        if (loss > YOURS) problems.push(`${say}: too weak to teach`);
      } else if (m.mistake ? loss < MISTAKE : loss > THEIRS) problems.push(`${say}: ${m.mistake ? "not really a mistake" : 'a mistake; mark it "mistake" or change it'}`);
    });
    const end = forSide(evals.at(-1)!, l.side);
    if (end < END) problems.push(`${b.id}: you end at ${end.toFixed(0)}%`);
  }

  // The famous game.
  const g = l.game;
  let game: LineMove[] = [];
  try {
    game = gameLine(g);
  } catch (e) {
    problems.push(`game: ${(e as Error).message}`);
  }
  if (game.length) {
    const target = new Chess();
    opening.moves.split(" ").forEach((s) => target.move(s));
    if (!game.some((m) => positionKey(m.after) === positionKey(target.fen()))) problems.push("the famous game never reaches this opening");
    words("intro", g.intro, 200);
    words("end", g.end, 220);
    words("ask", g.ask.prompt, 110);
    for (const [ply, text] of Object.entries(g.notes)) {
      if (!game[Number(ply) - 1]) problems.push(`game note at ply ${ply}: there is no such move`);
      words(`game ${game[Number(ply) - 1]?.label}`, text, 150);
    }
    const n = Object.keys(g.notes).length;
    if (n < 6 || n > 14) problems.push(`${n} notes on the game; 6 to 14, please`);
    if (new Chess(game.at(-1)!.after).isCheckmate() && (g.result === "1-0") !== (game.at(-1)!.color === "w")) problems.push("the result doesn't fit the mate on the board");
    const ask = game[g.ask.ply - 1];
    if (!ask) problems.push("the move to find isn't in the game");
    else {
      const [before, after] = await Promise.all([evaluate(ask.before), evaluate(ask.after)]);
      const loss = forSide(before, ask.color) - forSide(after, ask.color);
      notes.push(`find ${ask.label}: loses ${Math.max(0, loss).toFixed(1)}, engine ${uciToSan(ask.before, before.best)} ${formatEval(before)}, second ${uciToSan(ask.before, before.second?.move)} ${before.second ? formatEval(before.second) : ""}`);
      if (loss > 3) problems.push(`the move to find, ${ask.label}, loses ${loss.toFixed(1)}: pick another moment`);
      if (g.notes[g.ask.ply] === undefined) problems.push("the move to find needs a note saying why it works");
      if (g.notes[g.ask.ply - 1]?.includes(ask.san)) problems.push("the note before the move to find gives it away");
    }
    if (withSources) {
      const sans = game.map((m) => bare(m.san));
      if (new URL(g.sources[0] || "x:a").host === new URL(g.sources[1] || "x:b").host) problems.push("the two sources should be different sites");
      for (const url of g.sources) {
        try {
          const run = await sourceRun(url, sans);
          notes.push(`source ${url}: ${run} of ${sans.length} moves`);
          if (run < sans.length) problems.push(`source ${url}: agrees for ${run} of ${sans.length} moves, then ${game[run]?.label}`);
        } catch (e) {
          problems.push(`source ${url}: ${(e as Error).message}`);
        }
      }
    }
  }
  return { problems, notes };
}

const ids = only.length ? only : OPENINGS.map((o) => o.id);
const saved: Record<string, { key: string; depth: number }> = {};
let failed = 0;
const queue = [...ids];
async function worker() {
  const engine = newEngine();
  for (let id = queue.shift(); id; id = queue.shift()) {
    const file = new URL(`../src/lib/opening-lessons/${id}.ts`, import.meta.url);
    if (!existsSync(file)) {
      console.log(`\nMISSING ${id}`);
      failed++;
      continue;
    }
    const { lesson } = (await import(file.href)) as { lesson: OpeningLesson };
    const { problems, notes } = await check(lesson, engine);
    const out = [`\n${problems.length ? "FAIL" : "PASS"} ${id}`, ...(only.length ? notes.map((n) => `  ${n}`) : []), ...problems.map((p) => `  ! ${p}`)];
    console.log(out.join("\n"));
    if (problems.length) failed++;
    else saved[id] = { key: lessonKey(lesson), depth: DEPTH };
  }
  engine.terminate();
}
await Promise.all(Array.from({ length: Math.min(AT_ONCE, ids.length) }, worker));
if (!only.length) {
  const out = new URL("../src/lib/opening-lessons/verified.json", import.meta.url);
  const was = existsSync(out) ? readFileSync(out, "utf8") : "";
  const now = JSON.stringify(Object.fromEntries(ids.filter((id) => saved[id]).map((id) => [id, saved[id]])), null, 1) + "\n";
  if (now !== was) writeFileSync(out, now);
}
if (failed) {
  console.log(`\n${failed} lesson(s) failed`);
  process.exitCode = 1;
}
