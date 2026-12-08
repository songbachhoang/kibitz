// Builds src/lib/opening-book.generated.json: the opening theory past the named lines, counted from
// real games between strong players (Lichess games are public domain, CC0).
//   node scripts/build-opening-book.mjs <games.pgn> [more.pgn …]
// Fetch the games with scripts/fetch-top-games.mjs. For every position in the first MAX_PLY plies we
// count the games that reached it and the moves played from it. A move is book when at least
// MIN_GAMES games and MIN_PLAYERS different players played it (so one player's pet line isn't
// enough) and it was at least MIN_SHARE of the games from that position, starting from the initial
// position and only following book moves. The file keeps each book position (the 32-bit key from
// position-key.mjs) with how many games reached it (by any move order: a transposition counts the
// same), and for each position with book moves the one played most from it ("best"), which the drill
// lines follow and the app shows first.
import { createReadStream, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { Chess } from "chess.js";
import { positionKey } from "../src/lib/position-key.mjs";

export const MAX_PLY = 32;
export const MIN_GAMES = 3;
export const MIN_PLAYERS = 2;
export const MIN_SHARE = 0.05;

const files = process.argv.slice(2);
if (!files.length) throw new Error("usage: node scripts/build-opening-book.mjs <games.pgn> [more.pgn …]");

const RESULT = /^(1-0|0-1|1\/2-1\/2|\*)$/;
/** SAN moves of one game's movetext (comments, NAGs, variations and move numbers dropped). */
function sansOf(movetext) {
  let s = movetext.replace(/\{[^}]*\}/g, " ").replace(/;[^\n]*/g, " ");
  while (/\([^()]*\)/.test(s)) s = s.replace(/\([^()]*\)/g, " ");
  return s
    .replace(/\$\d+/g, " ")
    .replace(/\d+\.(\.\.)?/g, " ")
    .split(/\s+/)
    .filter((t) => t && !RESULT.test(t));
}

async function* games(file) {
  let headers = [];
  let moves = [];
  const rl = createInterface({ input: createReadStream(file, "utf8"), crlfDelay: Infinity });
  for await (const line of rl) {
    if (line.startsWith("[")) {
      if (moves.length) {
        yield { headers, movetext: moves.join(" ") };
        headers = [];
        moves = [];
      }
      headers.push(line);
    } else if (line.trim()) moves.push(line);
  }
  if (moves.length) yield { headers, movetext: moves.join(" ") };
}

const reached = new Map(); // position key → games that reached it
const played = new Map(); // position key → Map(san → { games, players: Set of who played it })
const fens = new Map(); // position key → a FEN of it, to walk the tree afterwards
const seen = new Set(); // game ids, so a game between two top players counts once
const START = new Chess().fen();
let count = 0;
let skipped = 0;

for (const file of files) {
  for await (const { headers, movetext } of games(file)) {
    const site = headers.find((h) => h.startsWith("[Site "));
    if (site) {
      if (seen.has(site)) continue;
      seen.add(site);
    }
    const variant = headers.find((h) => h.startsWith("[Variant "));
    const setUp = headers.find((h) => h.startsWith("[FEN "));
    if ((variant && !variant.includes('"Standard"')) || setUp) {
      skipped++;
      continue;
    }
    const name = (tag) => headers.find((h) => h.startsWith(`[${tag} `))?.slice(tag.length + 3, -2) ?? "?";
    const players = { w: name("White"), b: name("Black") };
    const c = new Chess();
    const inGame = new Set(); // a position repeated in one game counts once
    try {
      for (const san of sansOf(movetext).slice(0, MAX_PLY)) {
        const from = positionKey(c.fen());
        if (!fens.has(from)) fens.set(from, c.fen());
        const by = players[c.turn()];
        const move = c.move(san).san;
        const to = positionKey(c.fen());
        if (inGame.has(to)) continue;
        inGame.add(to);
        reached.set(to, (reached.get(to) ?? 0) + 1);
        const m = played.get(from) ?? new Map();
        const e = m.get(move) ?? { games: 0, players: new Set() };
        e.games++;
        e.players.add(by);
        m.set(move, e);
        played.set(from, m);
      }
    } catch {
      // an illegal or unreadable move: keep the moves before it
    }
    count++;
  }
}

// Walk from the initial position along book moves only.
const book = {};
const best = {};
const startKey = positionKey(START);
const queue = [startKey];
const total = (key) => (key === startKey ? count : (reached.get(key) ?? 0));
while (queue.length) {
  const key = queue.shift();
  const moves = played.get(key);
  if (!moves) continue;
  const n = [...moves.values()].reduce((a, e) => a + e.games, 0);
  const c = new Chess(fens.get(key));
  let most = 0;
  for (const [san, { games, players }] of moves) {
    if (games < MIN_GAMES || players.size < MIN_PLAYERS || games < MIN_SHARE * n) continue;
    if (games > most) [best[key], most] = [san, games];
    const next = new Chess(c.fen());
    next.move(san);
    const to = positionKey(next.fen());
    if (to in book) continue;
    book[to] = total(to);
    queue.push(to);
  }
}

const out = join(dirname(fileURLToPath(import.meta.url)), "../src/lib/opening-book.generated.json");
const json = JSON.stringify({ source: "lichess.org games (CC0)", games: count, maxPly: MAX_PLY, minGames: MIN_GAMES, minPlayers: MIN_PLAYERS, minShare: MIN_SHARE, book, best });
writeFileSync(out, json);
console.log(`${count} games (${skipped} skipped), ${Object.keys(book).length} book positions, ${Object.keys(best).length} most-played moves, ${(json.length / 1024).toFixed(0)} KB → ${out}`);
