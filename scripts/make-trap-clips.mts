// Makes the short videos of Trap school (public/clips/<trap id>.mp4), which the app's "Share clip"
// sends. Vertical, 1080 by 1920, no sound: the opening, the mistake, two seconds to see the answer,
// the punish, then the move to play instead. The moves come from src/lib/traps.ts and the words from
// src/lib/trap-clips.ts. About a minute for all of them.
//   npm run clips                 every trap
//   npm run clips -- legal elephant   only these
// Needs ffmpeg (brew install ffmpeg).
import { spawn } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Chess, type Square } from "chess.js";
import sharp from "sharp";
import { CLIP_WORDS, clipDodge, clipKey, clipMoves, clipRows } from "../src/lib/trap-clips";
import { getTrap, TRAPS, trapLine, type Trap } from "../src/lib/traps";

const root = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(root, "public/clips");
const MADE = join(root, "src/lib/trap-clips.made.json");
const AT_ONCE = 5;

const W = 1080;
const H = 1920;
const FPS = 30;
// Reels, Shorts and TikTok lay their buttons over the top, the right edge and the bottom third, so
// every word is above the board and inside x 90 to 960, and the board is clear of the right edge.
const S = 105; // a square
const BOARD = S * 8;
const BX = 120;
const BY = 660;
const WORDS = { y: 350, h: 190, size: 72, rows: 2 } as const;
const LOW = { y: 548, h: 92, size: 56, rows: 1 } as const;
const TIMER = { x: BX + 220, y: 590, w: 400, h: 12 };

const NIGHT = { ground: "#0e1320", ink: "#f5f7ff", dim: "#9aa5c4", red: "#ff4d57", teal: "#2dd4bf", gold: "#ffc83d" };
const FONT = `font-family="Inter Variable, Inter"`;

type Rgb = [number, number, number];
const LAST: Rgb = [255, 200, 61];
const MATE: Rgb = [255, 77, 87];

type Look = {
  fen: string;
  /** The move that led here, or the one being played. */
  last?: string;
  /** How far that move has come, 0 to 1, while it slides. */
  slide?: number;
  badge?: Buffer;
  words: string;
  low?: string;
  lowColor?: string;
  timer?: number;
};

/** The rook's part of castling, if this move is that. */
function rookOf(fen: string, uci: string): [string, string] | undefined {
  if (new Chess(fen).get(uci.slice(0, 2) as Square)?.type !== "k") return;
  const rank = uci[1];
  if (uci[0] === "e" && uci[2] === "g") return [`h${rank}`, `f${rank}`];
  if (uci[0] === "e" && uci[2] === "c") return [`a${rank}`, `d${rank}`];
}

const raw = (svg: string, w: number, h: number) => sharp(Buffer.from(svg)).resize(w, h).ensureAlpha().raw().toBuffer();
const svg = (w: number, h: number, inside: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${inside}</svg>`;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

async function film(t: Trap, file: string) {
  const flipped = trapLine(t).trapper === "b";
  const { moves, lead } = clipMoves(t);
  const words = CLIP_WORDS[t.id];

  // Everything that is drawn more than once, as raw pixels.
  const BADGE = 68;
  const badge = (color: string, inside: string) =>
    raw(svg(76, 76, `<circle cx="38" cy="38" r="35" fill="${color}" stroke="${NIGHT.ground}" stroke-width="6"/>${inside}`), BADGE, BADGE);
  const sign = (s: string) => `<text x="38" y="51" ${FONT} font-weight="900" font-size="36" text-anchor="middle" fill="#0b1020">${s}</text>`;
  const [bad, good, better] = await Promise.all([
    badge(NIGHT.red, sign("??")),
    badge(NIGHT.teal, sign("!!")),
    badge("#3ccf7e", `<path d="M24 39l10 10 19-21" fill="none" stroke="#0b1020" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`),
  ]);
  const art = join(root, "mobile/node_modules/react-native-chessboard/src/assets");
  const pieces = new Map<string, Buffer>();
  for (const color of ["w", "b"])
    for (const type of "pnbrqk") pieces.set(color + type, await sharp(join(art, `${color}${type}.png`)).resize(S, S).ensureAlpha().raw().toBuffer());

  const icon = await sharp(join(root, "mobile/assets/images/icon.png"))
    .resize(60, 60)
    .composite([{ input: Buffer.from(svg(60, 60, `<rect width="60" height="60" rx="15"/>`)), blend: "dest-in" }])
    .png()
    .toBuffer();
  const squares = Array.from({ length: 64 }, (_, i) => {
    const x = i % 8;
    const y = i >> 3;
    return `<rect x="${BX + x * S}" y="${BY + y * S}" width="${S}" height="${S}" fill="${(x + y) % 2 ? "#5d74a3" : "#c9d4ea"}"/>`;
  }).join("");
  const empty = await sharp(
    Buffer.from(
      svg(
        W,
        H,
        `<rect width="${W}" height="${H}" fill="${NIGHT.ground}"/>
        <text x="${BX + 76}" y="315" ${FONT} font-weight="900" font-size="38" fill="${NIGHT.ink}">Matewise</text>
        <text x="${BX + BOARD}" y="314" ${FONT} font-weight="700" font-size="32" text-anchor="end" fill="${NIGHT.dim}">${esc(t.name)}</text>
        <clipPath id="r"><rect x="${BX}" y="${BY}" width="${BOARD}" height="${BOARD}" rx="26"/></clipPath><g clip-path="url(#r)">${squares}</g>`
      )
    )
  )
    .composite([{ input: icon, left: BX, top: 272 }])
    .removeAlpha()
    .raw()
    .toBuffer();

  const text = new Map<string, Promise<Buffer>>();
  const say = (said: string, box: { h: number; size: number; rows: 1 | 2 }, color: string) => {
    const key = [said, box.size, color].join("|");
    if (!text.has(key)) {
      const rows = box.rows === 1 ? [said] : clipRows(said);
      const step = box.size * 1.14;
      const top = (box.h - rows.length * step) / 2 + box.size * 0.9;
      const inside = rows
        .map((r, i) => `<text x="${W / 2}" y="${top + i * step}" ${FONT} font-weight="900" font-size="${box.size}" text-anchor="middle" fill="${color}">${esc(r)}</text>`)
        .join("");
      text.set(key, raw(svg(W, box.h, inside), W, box.h));
    }
    return text.get(key)!;
  };

  const corner = (square: string): [number, number] => {
    const x = square.charCodeAt(0) - 97;
    const y = 8 - Number(square[1]);
    return flipped ? [BX + (7 - x) * S, BY + (7 - y) * S] : [BX + x * S, BY + y * S];
  };
  const mix = (f: Buffer, o: number, c: ArrayLike<number>, i: number, a: number) => {
    for (let k = 0; k < 3; k++) f[o + k] += (c[i + k] - f[o + k]) * a;
  };
  const lay = (f: Buffer, img: Buffer, w: number, h: number, left: number, top: number) => {
    const [x0, y0] = [Math.round(left), Math.round(top)];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (img[i + 3]) mix(f, ((y + y0) * W + x + x0) * 3, img, i, img[i + 3] / 255);
      }
  };
  const tint = (f: Buffer, [x0, y0]: [number, number], w: number, h: number, c: Rgb, a: number) => {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) mix(f, (y * W + x) * 3, c, 0, a);
  };

  async function draw(k: Look) {
    const f = Buffer.from(empty);
    const from = k.last?.slice(0, 2);
    const to = k.last?.slice(2, 4);
    for (const sq of [from, to]) if (sq) tint(f, corner(sq), S, S, LAST, 0.5);
    const c = new Chess(k.fen);
    const sliding = k.slide !== undefined;
    if (!sliding && c.isCheckmate()) tint(f, corner(c.findPiece({ type: "k", color: c.turn() })[0]), S, S, MATE, 0.75);
    const rook = sliding ? rookOf(k.fen, k.last!) : undefined;
    const late: [Buffer, number, number][] = []; // the pieces on the move, over the others
    for (const p of c.board().flat()) {
      if (!p) continue;
      const img = pieces.get(p.color + p.type)!;
      const [x, y] = corner(p.square);
      const goal = !sliding ? undefined : p.square === from ? to : p.square === rook?.[0] ? rook[1] : undefined;
      if (goal) {
        const [gx, gy] = corner(goal);
        const e = 1 - (1 - k.slide!) ** 3;
        late.push([img, x + (gx - x) * e, y + (gy - y) * e]);
      } else if (!(sliding && p.square === to && k.slide! > 0.7)) lay(f, img, S, S, x, y);
    }
    for (const [img, x, y] of late) lay(f, img, S, S, x, y);
    if (k.badge && to && !sliding) {
      const [x, y] = corner(to);
      lay(f, k.badge, BADGE, BADGE, Math.min(x + S - 40, BX + BOARD - 54), Math.max(y - 26, BY - 20));
    }
    lay(f, await say(k.words, WORDS, NIGHT.ink), W, WORDS.h, 0, WORDS.y);
    if (k.low) lay(f, await say(k.low, LOW, k.lowColor ?? NIGHT.dim), W, LOW.h, 0, LOW.y);
    if (k.timer !== undefined) {
      tint(f, [TIMER.x, TIMER.y], TIMER.w, TIMER.h, [43, 53, 80], 1);
      tint(f, [TIMER.x, TIMER.y], Math.round(TIMER.w * k.timer), TIMER.h, LAST, 1);
    }
    return f;
  }

  // Level 4.0 plays on old phones; the sharing apps take it as it is.
  const ff = spawn(
    "ffmpeg",
    ["-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${W}x${H}`, "-r", `${FPS}`, "-i", "-"].concat(
      ["-vf", "scale=out_color_matrix=bt709", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"],
      ["-c:v", "libx264", "-preset", "slow", "-tune", "animation", "-crf", "24", "-profile:v", "high", "-level", "4.0", "-refs", "4", "-pix_fmt", "yuv420p", "-movflags", "+faststart", file]
    ),
    { stdio: ["pipe", "ignore", "inherit"] }
  );
  const closed = new Promise<void>((ok, no) => {
    ff.on("error", no);
    ff.stdin.on("error", no);
    ff.on("close", (code) => (code ? no(new Error(`ffmpeg stopped with ${code}`)) : ok()));
  });
  closed.catch(() => undefined); // reported where it is awaited
  let frames = 0;
  const show = async (k: Look, seconds: number) => {
    const f = await draw(k);
    for (let n = Math.round(seconds * FPS); n > 0; n--) {
      frames++;
      if (!ff.stdin.write(f)) await Promise.race([new Promise((ok) => ff.stdin.once("drain", ok)), closed]);
    }
  };
  /** A move sliding to its square, then the position it leaves for `rest` seconds. */
  const play = async (m: { uci: string; before: string; after: string }, slide: number, rest: number, on: Omit<Look, "fen">, landed?: Partial<Look>) => {
    const n = Math.max(1, Math.round(slide * FPS));
    for (let i = 1; i <= n; i++) await show({ ...on, badge: undefined, fen: m.before, last: m.uci, slide: i / n }, 1 / FPS);
    await show({ ...on, fen: m.after, last: m.uci, ...landed }, rest);
  };

  // The opening. However long it is, it gets five seconds.
  await show({ fen: moves[0].before, words: words.tempt, low: t.opening.split(":")[0] }, 0.9);
  const each = Math.min(0.5, 5 / lead);
  for (const m of moves.slice(0, lead - 1)) await play(m, each * 0.55, each * 0.45, { words: words.tempt, low: m.label });
  const mistake = moves[lead - 1];
  await play(mistake, 0.35, 1.3, { words: words.tempt, low: mistake.label }, { low: `${mistake.label}??`, lowColor: NIGHT.red, badge: bad });

  const ask = `${flipped ? "Black" : "White"} to play. See it?`;
  const wait = Math.round(2.2 * FPS);
  for (let i = 0; i < wait; i++) await show({ fen: mistake.after, last: mistake.uci, badge: bad, words: ask, timer: 1 - i / wait }, 1 / FPS);

  const answer = moves.slice(lead);
  for (const [i, m] of answer.entries()) {
    const end = i === answer.length - 1;
    const on = { words: "Here’s the answer", low: m.label, lowColor: i % 2 ? undefined : NIGHT.teal, badge: i ? undefined : good };
    await play(m, 0.35, end ? 2.4 : i ? 0.6 : 0.9, on, end ? { words: words.end } : undefined);
  }

  const out = { words: "How to stay out of it", low: clipDodge(t), lowColor: NIGHT.gold };
  await show({ fen: mistake.before, last: moves[lead - 2].uci, ...out }, t.instead ? 0.7 : 2.4);
  if (t.instead) {
    const m = new Chess(mistake.before).move(t.instead);
    await play({ uci: m.lan, before: m.before, after: m.after }, 0.35, 1.8, out, { badge: better });
  }
  ff.stdin.end();
  await closed;
  return frames / FPS;
}

const [mode, ...rest] = process.argv.slice(2);
if (mode === "--film") {
  // One trap in its own process, started below.
  const [id, file] = rest;
  const seconds = await film(getTrap(id)!, file);
  console.log(`${id}  ${seconds.toFixed(1)} s, ${Math.round(statSync(file).size / 1024)} KB`);
} else {
  const ids = mode ? [mode, ...rest] : TRAPS.map((t) => t.id);
  const unknown = ids.filter((id) => !getTrap(id));
  if (unknown.length) throw new Error(`No such trap: ${unknown.join(", ")}`);
  mkdirSync(OUT, { recursive: true });
  const work = mkdtempSync(join(tmpdir(), "trap-clips-"));
  // The words are set in the app's own typeface, whatever is installed on this computer.
  const fonts = join(work, "fonts.conf");
  writeFileSync(
    fonts,
    `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>${join(root, "docs/brand/fonts")}</dir><cachedir>${join(work, "cache")}</cachedir></fontconfig>`
  );
  const made: Record<string, string> = existsSync(MADE) ? JSON.parse(readFileSync(MADE, "utf8")) : {};
  const queue = [...ids];
  const failed: string[] = [];
  const worker = async () => {
    for (let id = queue.shift(); id; id = queue.shift()) {
      const file = join(work, `${id}.mp4`);
      const code = await new Promise((done) =>
        spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), "--film", id!, file], {
          stdio: "inherit",
          env: { ...process.env, FONTCONFIG_FILE: fonts },
        }).on("close", done)
      );
      if (code) failed.push(id);
      else {
        copyFileSync(file, join(OUT, `${id}.mp4`));
        made[id] = clipKey(getTrap(id)!);
      }
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  rmSync(work, { recursive: true });
  writeFileSync(MADE, JSON.stringify(Object.fromEntries(TRAPS.flatMap((t) => (made[t.id] ? [[t.id, made[t.id]]] : []))), null, 2) + "\n");
  if (failed.length) throw new Error(`Not made: ${failed.join(", ")}`);
}
