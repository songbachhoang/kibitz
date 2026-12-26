// Player levels: Just starting, Improving (the app as it was first built) and Club. A level only
// changes what comes first and how reviews are worded; every school stays reachable at every level.
import type { GameMeta, Side } from "./types";
import type { Theme } from "./positional";
import type { TurningPoint } from "./lesson";

export type Level = "beginner" | "improving" | "club";
export const LEVEL_ORDER: Level[] = ["beginner", "improving", "club"];

export const LEVELS: Record<Level, { name: string; who: string; changes: string }> = {
  beginner: {
    name: "Just starting",
    who: "I'm learning the rules, or I often lose pieces without noticing.",
    changes: "The basics come first, puzzles are easier, and reviews are in plain words.",
  },
  improving: {
    name: "Improving",
    who: "I know the basics and want to stop throwing games away.",
    changes: "Your pattern and turning points first, then puzzles by theme, easiest first.",
  },
  club: {
    name: "Club",
    who: "I know my openings and want to sharpen plans and endgames.",
    changes: "Your opening exits, the endgame school and pawn structures come first.",
  },
};

export type RatedSite = "chesscom" | "lichess";

/** Where each site's ratings split the levels. Lichess runs about 400 higher at this range. */
export const RATING_CUTS: Record<RatedSite, [number, number]> = {
  chesscom: [600, 1300],
  lichess: [1100, 1700],
};

export function levelForRating(site: RatedSite, rating: number): Level {
  const [a, b] = RATING_CUTS[site];
  return rating < a ? "beginner" : rating < b ? "improving" : "club";
}

type RatedGame = Pick<GameMeta, "source" | "whiteElo" | "blackElo" | "timeClass" | "endTime" | "variant"> & { side?: Side };

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};

export type RatedLevel = { level: Level; site: RatedSite; rating: number };

/**
 * The level your ratings point to: the median of your last 10 rapid or blitz games on the site you
 * play most (rapid and blitz ratings sit close). With fewer than 3 of those, any rated game counts.
 * Undefined only when no game has your rating.
 */
export function levelFromGames(games: RatedGame[]): RatedLevel | undefined {
  const rated = games
    .filter((g) => (g.source === "chesscom" || g.source === "lichess") && g.side && !g.variant) // Chess960 has a rating of its own
    .map((g) => ({ site: g.source as RatedSite, endTime: g.endTime, rating: g.side === "w" ? g.whiteElo : g.blackElo, main: g.timeClass === "rapid" || g.timeClass === "blitz" }))
    .filter((g): g is { site: RatedSite; endTime: number; rating: number; main: boolean } => typeof g.rating === "number" && g.rating > 0)
    .sort((a, b) => b.endTime - a.endTime);
  const most = (list: typeof rated) =>
    (["chesscom", "lichess"] as const).map((site) => list.filter((g) => g.site === site).slice(0, 10)).sort((a, b) => b.length - a.length)[0];
  const main = most(rated.filter((g) => g.main));
  const best = main.length >= 3 ? main : most(rated);
  if (!best.length) return undefined;
  const rating = median(best.map((g) => g.rating));
  return { level: levelForRating(best[0].site, rating), site: best[0].site, rating };
}

/** How far past a cut a rating has to go before the level changes, so one game can't flip Home back and forth. */
const SETTLE = 50;

/** The level to use now, given the one you had: a rating within 50 points of the cut between them keeps it. */
export function settleLevel(had: Level | undefined, now: RatedLevel): Level {
  if (!had || had === now.level) return now.level;
  const toward = now.rating + (LEVEL_ORDER.indexOf(now.level) > LEVEL_ORDER.indexOf(had) ? -SETTLE : SETTLE);
  return levelForRating(now.site, toward);
}

// ---- Libraries: which items each level should meet first ----------------------------------------

export const CONCEPT_LEVEL: Record<string, Level> = {
  "loose-pieces": "beginner",
  counting: "beginner",
  forks: "beginner",
  "back-rank": "beginner",
  "castle-early": "beginner",
  development: "beginner",
  "checks-captures-threats": "beginner",
  "blunder-check": "beginner",
  "pawn-races": "beginner",
  "active-king": "beginner",
  pins: "improving",
  skewers: "improving",
  "discovered-attacks": "improving",
  "remove-the-defender": "improving",
  "trapped-pieces": "improving",
  "pawn-shield": "improving",
  "open-files-king": "improving",
  "attack-the-king": "improving",
  "doubled-pawns": "improving",
  "passed-pawns": "improving",
  "open-files": "improving",
  "worst-piece": "improving",
  "opponents-plan": "improving",
  opposition: "improving",
  "rule-of-the-square": "improving",
  "in-between-moves": "club",
  deflection: "club",
  "isolated-pawn": "club",
  outposts: "club",
  "bishop-pair": "club",
  "rook-behind-passer": "club",
};

export const ENDGAME_LEVEL: Record<string, Level> = {
  "queen-mate": "beginner",
  "rook-mate": "beginner",
  "two-rooks": "beginner",
  opposition: "improving",
  "key-squares": "improving",
  "king-pawn-draw": "improving",
  square: "improving",
  "rook-pawn": "improving",
  "outside-passer": "improving",
  breakthrough: "improving",
  "protected-passer": "improving",
  "rook-behind": "improving",
  lucena: "club",
  philidor: "club",
  "wrong-bishop": "club",
  "queen-vs-pawn": "club",
  "queen-vs-rook-pawn": "club",
  "two-bishops": "club",
  triangulation: "club",
  trebuchet: "club",
  reti: "club",
  "short-side": "club",
  vancura: "club",
  "queen-vs-bishop-pawn": "club",
  "opposite-bishops": "club",
};

export const TRAP_LEVEL: Record<string, Level> = {
  "scholars-mate": "beginner",
  legal: "beginner",
  "blackburne-shilling": "beginner",
  "fishing-pole": "beginner",
  petrov: "beginner",
  "wayward-queen-fork": "beginner",
  "fools-mate": "beginner",
  "scandinavian-pin": "beginner",
  "trompowsky-loose-bishop": "beginner",
  "dutch-early-mate": "beginner",
  stafford: "improving",
  "kings-gambit-declined": "improving",
  "caro-kann-smothered-mate": "improving",
  elephant: "improving",
  englund: "improving",
  kieninger: "improving",
  "dutch-hopton": "improving",
  "froms-gambit": "improving",
  halosar: "improving",
  "berlin-discovered-check": "improving",
  "exchange-ruy-h-file": "improving",
  "dragon-knight-raid": "improving",
  "sicilian-queen-check": "improving",
  "wing-gambit-fork": "improving",
  "french-advance-queen-trap": "improving",
  "caro-kann-greedy-pawn": "improving",
  "caro-kann-f7-sacrifice": "improving",
  "modern-smothered-queen": "improving",
  "london-poisoned-pawn": "improving",
  "noahs-ark": "club",
  siberian: "club",
  "magnus-smith": "club",
  "queens-gambit-accepted": "club",
  lasker: "club",
  "petrov-pinned-knight": "club",
  "ponziani-check": "club",
  "morra-queen-snatch": "club",
  "cambridge-springs": "club",
  rubinstein: "club",
  fajarowicz: "club",
};

/** A short tag for an item's level, as shown in the library lists. */
export const LEVEL_TAG: Record<Level, string> = { beginner: "Basics", improving: "Improving", club: "Club" };

/**
 * Items sorted for a player: their own level's first, then the ones just above, then below; the
 * original order is kept within each. Items with no level stay at the end.
 */
export function forLevel<T>(items: T[], levelOf: (t: T) => Level | undefined, level: Level): T[] {
  const rank = (l?: Level) => {
    if (!l) return 9;
    const d = LEVEL_ORDER.indexOf(l) - LEVEL_ORDER.indexOf(level);
    return d === 0 ? 0 : d > 0 ? d : 3 - d;
  };
  return items.map((t, i) => ({ t, i, r: rank(levelOf(t)) })).sort((a, b) => a.r - b.r || a.i - b.i).map((x) => x.t);
}

// ---- Reviews in plain words --------------------------------------------------------------------

/** Themes a beginner's lesson keeps: things that win or lose material or the game, not quiet slips. */
const TACTICAL: Theme[] = ["loose-piece", "fork", "pin", "skewer", "back-rank", "king-attack", "missed-tactic", "bad-trade"];

/**
 * A beginner's turning points: at most two, only lost material, missed wins and mates (the big swings
 * the detectors tie to a tactic, or any blunder). Best moments stay as they are. If nothing fits, the
 * single biggest mistake is kept so the lesson still has a moment to replay.
 */
export function beginnerPoints(tps: TurningPoint[]): TurningPoint[] {
  const mistakes = tps.filter((t) => t.kind === "mistake");
  if (!mistakes.length) return tps;
  const swing = (t: TurningPoint) => t.winBefore - t.winAfter;
  const kept = mistakes.filter((t) => t.cls === "blunder" || (t.theme && TACTICAL.includes(t.theme)));
  const pool = kept.length ? kept : [mistakes.reduce((a, b) => (swing(b) > swing(a) ? b : a))];
  const top = [...pool].sort((a, b) => swing(b) - swing(a)).slice(0, 2);
  return tps.filter((t) => top.includes(t));
}

/** How the game stood for you, in words, from your winning chances (0–100). */
export function standing(win: number) {
  if (win >= 90) return "you were winning";
  if (win >= 65) return "you were better";
  if (win > 35) return "it was about equal";
  if (win > 10) return "you were worse";
  return "you were losing";
}

const WHITE_POV: Record<string, number> = { "+−": 3, "±": 2, "⩲": 1, "=": 0, "⩱": -1, "∓": -2, "−+": -3 };
const STAND = ["You're losing", "You're worse", "You're a bit worse", "About equal", "You're a bit better", "You're better", "You're winning"];

/** A chess-book symbol (White's point of view) as words for `side`: "±" for Black → "You're worse". */
export function symbolWords(symbol: string, side: Side) {
  const v = WHITE_POV[symbol];
  if (v === undefined) return symbol;
  return STAND[(side === "w" ? v : -v) + 3];
}

const PIECE: Record<string, string> = { K: "king", Q: "queen", R: "rook", B: "bishop", N: "knight" };

/** A move in words: "Nxe5" → "knight takes on e5", "e8=Q+" → "pawn to e8, becomes a queen, check". */
export function sanWords(san: string) {
  const check = san.endsWith("#") ? ", checkmate" : san.endsWith("+") ? ", check" : "";
  const s = san.replace(/[+#?!]+$/, "");
  if (s.startsWith("O-O-O")) return `castles queenside${check}`;
  if (s.startsWith("O-O")) return `castles kingside${check}`;
  const piece = PIECE[s[0]] ?? "pawn";
  const promo = s.match(/=([QRBN])/);
  const to = s.replace(/=.*/, "").slice(-2);
  const verb = s.includes("x") ? `takes on ${to}` : `to ${to}`;
  return `${piece} ${verb}${promo ? `, becomes a ${PIECE[promo[1]]}` : ""}${check}`;
}

/** A beginner's takeaway: one habit to carry into the next game, and the Basics page behind it. */
export function beginnerHabit(theme: Theme | "clean"): { heading: string; habit: string; concept: string } {
  if (theme === "development" || theme === "king-safety")
    return {
      heading: "Get your pieces out and castle",
      habit: "In the first ten moves, bring out a knight and a bishop on each side and castle before you go hunting. Move each piece once before you move any piece twice.",
      concept: "castle-early",
    };
  if (theme === "endgame-king" || theme === "pawns")
    return {
      heading: "Use your king when the queens are gone",
      habit: "Once most pieces are traded, walk your king to the middle and help your pawns. A pawn that reaches the last row becomes a queen.",
      concept: "active-king",
    };
  if (theme === "back-rank")
    return {
      heading: "Give your king a window",
      habit: "When your king hides behind three pawns, push one of them a square once the game calms down, so a rook or queen can't mate it on the back row.",
      concept: "back-rank",
    };
  if (theme === "clean")
    return {
      heading: "Keep doing the blunder check",
      habit: "Before every move, ask: what does my opponent's last move attack, and is the piece I'm moving safe on its new square?",
      concept: "blunder-check",
    };
  return {
    heading: "Check what's attacked before every move",
    habit: "Before every move, ask two questions: what did their last move attack, and can I take anything for free? Most games at the start are won and lost on pieces left hanging.",
    concept: "blunder-check",
  };
}
