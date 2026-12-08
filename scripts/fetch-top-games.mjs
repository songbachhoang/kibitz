// Fetches the recent rated games of Lichess's top players, for scripts/build-opening-book.mjs:
//   node scripts/fetch-top-games.mjs <out.pgn> [players per speed = 50] [games per player = 100]
// Takes the top players of the blitz, rapid and classical leaderboards and each one's last games at
// those speeds. Lichess games are public domain (CC0); these endpoints need no login. Requests go
// one at a time, as Lichess asks, and wait a minute after a 429. At ~3 games/s the default
// (~150 players × 100 games) takes about an hour.
import { createWriteStream } from "node:fs";

const [out, perSpeed = "50", perPlayer = "100"] = process.argv.slice(2);
if (!out) throw new Error("usage: node scripts/fetch-top-games.mjs <out.pgn> [players per speed] [games per player]");

const SPEEDS = ["blitz", "rapid", "classical"];
const headers = { "User-Agent": "matewise-opening-book (github.com/songbachhoang/kibitz)" };

async function get(url, accept) {
  for (;;) {
    const res = await fetch(url, { headers: { ...headers, Accept: accept } });
    if (res.status === 429) {
      console.error("429, waiting a minute");
      await new Promise((r) => setTimeout(r, 60_000));
      continue;
    }
    if (res.status === 404) return null; // e.g. an account closed since the leaderboard was read
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    return res.text();
  }
}

const players = new Set();
for (const speed of SPEEDS) {
  const body = await get(`https://lichess.org/api/player/top/${perSpeed}/${speed}`, "application/json");
  if (body === null) throw new Error(`no ${speed} leaderboard`);
  const top = JSON.parse(body);
  for (const u of top.users) players.add(u.username);
}
console.error(`${players.size} players`);

const file = createWriteStream(out);
let n = 0;
for (const name of players) {
  const q = new URLSearchParams({ max: perPlayer, rated: "true", perfType: SPEEDS.join(","), clocks: "false", evals: "false", opening: "false" });
  const pgn = await get(`https://lichess.org/api/games/user/${encodeURIComponent(name)}?${q}`, "application/x-chess-pgn");
  if (pgn === null) {
    console.error(`${name}: not found, skipped`);
    continue;
  }
  file.write(pgn.trim() + "\n\n");
  n += (pgn.match(/^\[Event /gm) ?? []).length;
  console.error(`${name}: ${n} games so far`);
}
file.end();
console.error(`${n} games → ${out}`);
