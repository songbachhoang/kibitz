// Builds src/lib/opening-lines.generated.json from Lichess's opening list (CC0-1.0), the same
// a.tsv … e.tsv as build-openings.mjs:
//   node scripts/build-opening-lines.mjs <folder>
// Two things for the opening trainer:
// - lines: for each opening in opening-plans.ts, a few named variations to drill. We only choose the
//   names below; the moves come from the list. A name that appears more than once takes its deepest
//   row of at most MAX plies; longer rows are cut to MAX. Rows shorter than MIN plies are left out.
// - main: in each book position with more than one book move, the move to show as "the book move":
//   the one played there by the first drill line below that reaches it (lines are listed most common
//   first), otherwise the one the most named lines go through.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Chess } from "chess.js";
import { positionKey } from "../src/lib/position-key.mjs";

const MIN = 11;
const MAX = 20;

/** Opening id (opening-plans.ts) → Lichess names of the variations to drill, most common first. */
const PICKS = {
  italian: ["Italian Game: Giuoco Pianissimo, Canal Variation", "Italian Game: Two Knights Defense, Fried Liver Attack", "Italian Game: Evans Gambit, McDonnell Defense, Main Line"],
  "ruy-lopez": ["Ruy Lopez: Closed", "Ruy Lopez: Berlin Defense, Berlin Wall", "Ruy Lopez: Marshall Attack, Main Line"],
  scotch: ["Scotch Game: Classical Variation, Blackburne Attack", "Scotch Game: Mieses Variation", "Scotch Game: Göring Gambit, Bardeleben Variation"],
  "four-knights": ["Four Knights Game: Spanish Variation, Symmetrical Variation", "Four Knights Game: Scotch Variation Accepted, Main Line", "Four Knights Game: Spanish Variation, Rubinstein Variation, Maróczy Variation"],
  petrov: ["Petrov's Defense: Classical Attack, Chigorin Variation, Main Line", "Petrov's Defense: Classical Attack, Mason Variation", "Petrov's Defense: Classical Attack, Staunton Variation"],
  vienna: ["Vienna Game: Vienna Gambit, Kaufmann Variation", "Vienna Game: Stanley Variation, Alekhine Variation", "Vienna Game: Stanley Variation, Frankenstein-Dracula Variation"],
  "kings-gambit": ["King's Gambit Accepted: Kieseritzky Gambit, Anderssen Defense", "King's Gambit Declined: Falkbeer Countergambit, Charousek Gambit, Main Line", "King's Gambit Declined: Classical, Réti Variation"],
  philidor: ["Philidor Defense: Lion Variation, Lion's Claw, with Be2 and c6", "Philidor Defense: Berger Variation", "Philidor Defense: Hanham Variation, Steiner Variation"],
  sicilian: [
    "Sicilian Defense: Najdorf Variation, English Attack",
    "Sicilian Defense: Dragon Variation, Yugoslav Attack",
    "Sicilian Defense: Lasker-Pelikan Variation, Sveshnikov Variation",
    "Sicilian Defense: Classical Variation",
    "Sicilian Defense: Accelerated Dragon, Maróczy Bind",
    "Sicilian Defense: Alapin Variation, Barmen Defense, Central Exchange",
  ],
  french: ["French Defense: Advance Variation, Main Line", "French Defense: Winawer Variation, Poisoned Pawn Variation", "French Defense: Tarrasch Variation, Closed Variation", "French Defense: Classical Variation, Steinitz Variation"],
  "caro-kann": ["Caro-Kann Defense: Classical Variation, Main Line", "Caro-Kann Defense: Advance Variation, Van der Wiel Attack", "Caro-Kann Defense: Panov Attack", "Caro-Kann Defense: Exchange Variation, Rubinstein Variation"],
  scandinavian: ["Scandinavian Defense: Lasker Variation", "Scandinavian Defense: Grünfeld Variation", "Scandinavian Defense: Schiller-Pytel Variation, Modern Variation"],
  pirc: ["Pirc Defense: Classical Variation, Quiet System, Czech Defense", "Pirc Defense: Austrian Attack, Weiss Variation", "Pirc Defense: Austrian Attack, Unzicker Attack, Bronstein Variation"],
  alekhine: ["Alekhine Defense: Modern Variation, Keres Variation", "Alekhine Defense: Four Pawns Attack, Main Line", "Alekhine Defense: Exchange Variation, Voronezh Variation"],
  qgd: ["Queen's Gambit Declined: Orthodox Defense, Main Line", "Queen's Gambit Declined: Exchange Variation, Positional Variation", "Queen's Gambit Declined: Tartakower Defense", "Queen's Gambit Declined: Lasker Defense"],
  qga: ["Queen's Gambit Accepted: Classical Defense, Main Line", "Queen's Gambit Accepted: Classical Defense, Alekhine System, Main Line", "Queen's Gambit Accepted: Normal Variation, Traditional System"],
  slav: ["Slav Defense: Czech Variation, Classical System, Main Line", "Slav Defense: Exchange Variation, Symmetrical Line", "Slav Defense: Modern Line"],
  "semi-slav": ["Semi-Slav Defense: Meran Variation", "Semi-Slav Defense: Botvinnik Variation", "Semi-Slav Defense: Moscow Variation", "Semi-Slav Defense: Anti-Moscow Gambit"],
  london: ["Queen's Pawn Game: London System"],
  "kings-indian": ["King's Indian Defense: Orthodox Variation, Classical System", "King's Indian Defense: Sämisch Variation", "King's Indian Defense: Petrosian Variation", "King's Indian Defense: Four Pawns Attack"],
  "nimzo-indian": ["Nimzo-Indian Defense: Rubinstein System, Hübner Variation", "Nimzo-Indian Defense: Classical Variation, Noa Variation, Main Line", "Nimzo-Indian Defense: Sämisch Variation", "Nimzo-Indian Defense: Normal Variation, Gligoric System"],
  "queens-indian": ["Queen's Indian Defense: Fianchetto Variation, Kramnik Variation", "Queen's Indian Defense: Kasparov-Petrosian Variation, Classical Variation", "Queen's Indian Defense: Classical Variation, Traditional Variation, Main Line"],
  grunfeld: ["Grünfeld Defense: Exchange Variation, Modern Exchange Variation", "Grünfeld Defense: Exchange Variation, Classical Variation", "Grünfeld Defense: Russian Variation, Smyslov Variation"],
  benoni: ["Benoni Defense: Classical Variation", "Benoni Defense: Taimanov Variation"],
  dutch: ["Dutch Defense: Leningrad Variation, Warsaw Variation", "Dutch Defense: Stonewall Variation", "Dutch Defense: Classical Variation"],
  catalan: ["Catalan Opening: Open Defense, Classical Line", "Catalan Opening: Closed"],
  english: ["English Opening: King's English Variation, Four Knights Variation, Fianchetto Line", "English Opening: Symmetrical Variation, Double Fianchetto", "English Opening: King's English Variation, Reversed Closed Sicilian"],
};

const dir = process.argv[2];
if (!dir) throw new Error("usage: node scripts/build-opening-lines.mjs <folder with a.tsv … e.tsv>");

const rows = [];
for (const f of ["a", "b", "c", "d", "e"]) {
  for (const row of readFileSync(join(dir, `${f}.tsv`), "utf8").trim().split("\n").slice(1)) {
    const [eco, name, pgn] = row.split("\t");
    const c = new Chess();
    c.loadPgn(pgn); // throws on an illegal move
    rows.push({ eco, name, sans: c.history() });
  }
}

// Every move along every named line: from which position, and how many named lines go through it.
const edges = new Map(); // position key → Map(san → count)
for (const { sans } of rows) {
  const c = new Chess();
  for (const san of sans) {
    const key = positionKey(c.fen());
    c.move(san);
    const m = edges.get(key) ?? new Map();
    m.set(san, (m.get(san) ?? 0) + 1);
    edges.set(key, m);
  }
}

const lines = {};
const curated = new Map(); // position key → the move the first drill line through it plays
let problems = 0;
for (const [id, names] of Object.entries(PICKS)) {
  lines[id] = [];
  for (const name of names) {
    const hits = rows.filter((r) => r.name === name);
    if (!hits.length) {
      console.error(`missing: ${name}`);
      problems++;
      continue;
    }
    const fit = hits.filter((r) => r.sans.length <= MAX).sort((a, b) => b.sans.length - a.sans.length)[0];
    const row = fit ?? hits.sort((a, b) => a.sans.length - b.sans.length)[0];
    const sans = row.sans.slice(0, MAX);
    if (sans.length < MIN) {
      console.error(`too short (${sans.length} plies): ${name}`);
      problems++;
      continue;
    }
    lines[id].push({ name, eco: row.eco, moves: sans.join(" ") });
    const c = new Chess();
    for (const san of sans) {
      const key = positionKey(c.fen());
      if (!curated.has(key)) curated.set(key, san);
      c.move(san);
    }
  }
}

const main = {};
for (const [key, m] of edges) {
  if (m.size < 2) continue;
  main[key] = curated.get(key) ?? [...m].sort((a, b) => b[1] - a[1])[0][0];
}

const out = join(dirname(fileURLToPath(import.meta.url)), "../src/lib/opening-lines.generated.json");
writeFileSync(out, JSON.stringify({ source: "lichess-org/chess-openings (CC0-1.0)", lines, main }));
const count = Object.values(lines).reduce((n, l) => n + l.length, 0);
console.log(`${count} drill lines for ${Object.keys(lines).length} openings, ${Object.keys(main).length} main moves → ${out}`);
if (problems) process.exit(1);
