import { describe, expect, it } from "vitest";
import { Chess } from "chess.js";
import { buildLesson } from "./lesson";
import { OPENINGS, openingPlan } from "./opening-plans";
import { bookMoves, bookSummary, DRILL_LINES, drillPuzzle, exitPuzzle, findExit, getLine, isLearned, linesFor, mainLine, moveLabel, numberedFrom, openingCard, yourExits } from "./opening-trainer";
import { bookGames, bookPrefix, isBook, mostPlayed } from "./openings";
import { summarize, type GameSummary } from "./pattern";
import { judge, solution } from "./practice";
import { dayAfter, deckStatus, INTERVALS, recordMiss, schedule } from "./srs";
import fixtures from "./__fixtures__/reviews.json";
import type { Review, Side } from "./types";

const games = fixtures as unknown as Record<string, { pgn: string; review: Review }>;
const fenAfter = (sans: string[]) => {
  const c = new Chess();
  sans.forEach((m) => c.move(m));
  return c.fen();
};
/** A sample game's review with its book moves counted against today's book (the fixtures keep the
 * count from when they were made). */
const current = (name: string): Review => {
  const { review } = games[name];
  const c = new Chess();
  const { plies, opening } = bookPrefix([c.fen(), ...review.moves.map((m) => (c.move(m.san), c.fen()))]);
  return { ...review, bookPlies: plies, opening };
};
const summaryOf = (name: string, side: Side, endTime = 1): GameSummary => {
  const { pgn } = games[name];
  const review = current(name);
  return summarize(name, endTime, buildLesson(review, side, /\[Result "([^"]+)"\]/.exec(pgn)![1]), review);
};

describe("drill lines", () => {
  const all = Object.values(DRILL_LINES).flat();

  it("cover every opening in the library, and only those", () => {
    for (const o of OPENINGS) expect(linesFor(o.id).length, o.id).toBeGreaterThan(0);
    for (const id of Object.keys(DRILL_LINES)) expect(OPENINGS.some((o) => o.id === id), id).toBe(true);
    expect(new Set(all.map((l) => l.id)).size).toBe(all.length);
    for (const l of all) expect(getLine(l.id)).toBe(l);
  });

  it("are legal and book all the way: 11–20 plies of the named line, then on to at most 30", () => {
    for (const l of all) {
      expect(l.named, l.name).toBeGreaterThanOrEqual(11);
      expect(l.named, l.name).toBeLessThanOrEqual(20);
      expect(l.moves.length, l.name).toBeGreaterThanOrEqual(l.named);
      expect(l.moves.length, l.name).toBeLessThanOrEqual(30);
      const c = new Chess();
      for (const san of l.moves) {
        expect(() => c.move(san), `${l.name}: ${san}`).not.toThrow();
        expect(isBook(c.fen()), `${l.name}: ${san}`).toBe(true);
      }
    }
  });

  it("go on past the name along the top players' most-played book move", () => {
    const longer = all.filter((l) => l.moves.length > l.named);
    expect(longer.length).toBeGreaterThanOrEqual(15);
    for (const l of longer) {
      const c = new Chess();
      l.moves.slice(0, l.named).forEach((m) => c.move(m));
      for (const san of l.moves.slice(l.named)) {
        // the move played most from this very position, not just the one into the most-reached position
        expect(mostPlayed(c.fen()), `${l.name}: ${san}`).toBe(san);
        c.move(san);
        expect(bookGames(c.fen()), `${l.name}: ${san}`).toBeGreaterThanOrEqual(3);
      }
      if (l.moves.length < 30) expect(mostPlayed(c.fen()), `${l.name} stops where the book does`).toBeUndefined();
    }
  });

  it("count as learned only after a clean run through the whole line, even once it grows", () => {
    const najdorf = linesFor("sicilian")[0];
    expect(najdorf.moves.length).toBeGreaterThan(najdorf.named);
    expect(isLearned(najdorf, undefined)).toBe(false);
    expect(isLearned(najdorf, { clean: 0, plies: najdorf.moves.length })).toBe(false);
    expect(isLearned(najdorf, { clean: 1 })).toBe(false); // saved when the line stopped at its name
    expect(isLearned(najdorf, { clean: 1, plies: najdorf.moves.length })).toBe(true);
    const canal = linesFor("italian")[0];
    expect(canal.moves.length).toBe(canal.named);
    expect(isLearned(canal, { clean: 1 })).toBe(true); // didn't grow: still learned
  });

  it("belong to the opening they're listed under", () => {
    for (const l of all) {
      const c = new Chess();
      const fens = [c.fen(), ...l.moves.map((m) => (c.move(m), c.fen()))];
      expect(openingPlan(bookPrefix(fens).opening?.name)?.id, l.name).toBe(l.opening);
    }
  });

  it("drill one side: the board plays the other side's moves, and the line ends on yours", () => {
    const canal = linesFor("italian")[0];
    expect(canal.name).toBe("Italian Game: Giuoco Pianissimo, Canal Variation");
    const w = drillPuzzle(canal, "w");
    expect(w.fen.split(" ")[1]).toBe("w");
    expect(w.lastMove).toBeUndefined();
    expect(w.line).toEqual(["e2e4", "e7e5", "g1f3", "b8c6", "f1c4", "f8c5", "d2d3", "g8f6", "b1c3", "d7d6", "c1g5"]);
    const b = drillPuzzle(canal, "b");
    expect(b.fen.split(" ")[1]).toBe("b");
    expect(b.lastMove).toBe("e2e4");
    expect(b.line).toEqual(["e7e5", "g1f3", "b8c6", "f1c4", "f8c5", "d2d3", "g8f6", "b1c3", "d7d6"]); // ...Bg5 dropped
    for (const l of all) {
      for (const side of ["w", "b"] as const) {
        const p = drillPuzzle(l, side);
        expect(p.line.length % 2, `${l.id} ${side}`).toBe(1);
        expect(p.line.length, `${l.id} ${side}`).toBeGreaterThanOrEqual(9); // at least 5 of your moves
        expect(() => solution(p)).not.toThrow();
      }
    }
  });

  it("the drill takes the line's moves and nothing else", () => {
    const p = drillPuzzle(linesFor("italian")[0], "w");
    const steps = solution(p);
    expect(judge(p, 0, steps[0].before, "e2e4")).toEqual({ ok: true, done: false, reply: "e7e5" });
    expect(judge(p, 4, steps[4].before, "f1c4").ok).toBe(true);
    expect(judge(p, 4, steps[4].before, "f1b5").ok).toBe(false); // Ruy Lopez: book, but not this line
    expect(judge(p, 10, steps[10].before, "c1g5")).toEqual({ ok: true, done: true, reply: undefined });
  });
});

describe("book moves", () => {
  it("lists the moves that stay in the book, the drill lines' choice first", () => {
    const giuoco = fenAfter(["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5"]);
    const sans = bookMoves(giuoco).map((m) => m.san);
    expect(sans[0]).toBe("d3"); // the first Italian line (Canal) plays d3 here
    expect(sans).toEqual(expect.arrayContaining(["c3", "b4", "d3", "O-O"]));
    expect(sans).not.toContain("h3");
    expect(bookMoves(fenAfter(["e4"]))[0].san).toBe("e5");
  });

  it("follows the main line from a position, ending on the side to move's move", () => {
    const line = mainLine(fenAfter(["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5"]), 3);
    expect(line.length).toBe(5);
    expect(line[0]).toBe("d2d3");
  });
});

describe("exits from your games", () => {
  it("counts a mainstream move past the named lines as book: 3…Nd7 against the Moscow Variation", () => {
    // No named line has 3...Nd7 (they have 3...Bd7 and 3...Nc6), but the top players play it.
    expect(isBook(fenAfter(["e4", "c5", "Nf3", "d6", "Bb5+", "Nd7"]))).toBe(true);
    expect(bookMoves(fenAfter(["e4", "c5", "Nf3", "d6", "Bb5+"])).map((m) => m.san)).toEqual(expect.arrayContaining(["Bd7", "Nc6", "Nd7"]));
    // So Hikaru's game stays in the book past it, to 5...g6 (5...a6 is the book move), and the opening
    // keeps its name.
    const hikaru = bookSummary(current("hikaru"));
    expect(hikaru.opening?.name).toBe("Sicilian Defense: Moscow Variation");
    expect(hikaru.plies).toBe(9);
    expect(hikaru.moves).toEqual(["e4", "c5", "Nf3", "d6", "Bb5+", "Nd7", "a4", "Nf6", "Nc3", "g6"]);
    expect(findExit(hikaru, "w")!.kind).toBe("theirs");
    const black = findExit(hikaru, "b")!;
    expect(black.kind).toBe("yours");
    expect(black.exit!.ply).toBe(9);
    expect(black.exit!.lastMove).toBe("b1c3");
    expect(moveLabel(black.exit!.ply, black.exit!.played)).toBe("5…g6");
    expect(black.exit!.book.map((m) => m.san)).toContain("a6");
    expect(numberedFrom(5, ["Bd7", "Bxd7+", "Qxd7", "c4"])).toBe("3…Bd7 4.Bxd7+ Qxd7 5.c4");
    // A summary saved with the older book, whose "first move out" (3...Nd7) is book now, is skipped:
    // where the game really left the book is past the moves it kept.
    expect(findExit(bookSummary(games.hikaru.review), "b")).toBeNull();
  });

  it("finds where you left the book in the sample games", () => {
    // Legal's mate: 3...Bg4 left the book (3...Be7, 3...Nc6 and 3...f5 are in it).
    const legal = findExit(bookSummary(current("legal")), "b")!;
    expect(legal.kind).toBe("yours");
    expect(legal.exit!.played).toBe("Bg4");
    expect(legal.exit!.book.map((m) => m.san)).toEqual(expect.arrayContaining(["Be7", "Nc6"]));
  });

  it("doesn't blame you when the book simply ran out", () => {
    // The Canal Variation ends at 6.Bg5 and the Blackburne-Kostić Gambit at 3...Nd4: nothing deeper to play.
    for (const name of ["club", "blackburne"]) {
      for (const side of ["w", "b"] as const) expect(findExit(bookSummary(current(name)), side)!.kind, `${name} ${side}`).toBe("ran-out");
    }
  });

  it("says when the game ended inside the book", () => {
    expect(findExit({ plies: 4, moves: ["e4", "e5", "Nf3", "Nc6"] }, "w")!.kind).toBe("stayed");
  });

  it("ignores games that didn't start from the initial position", () => {
    // bookPrefix gives 0 book plies to a game from a set-up position; every real first move is book.
    expect(findExit({ plies: 0, moves: ["Kd2"] }, "w")).toBeNull();
    const fromPosition = { ...games.legal.review, bookPlies: 0, opening: undefined };
    const { pgn } = games.legal;
    const s = summarize("x", 1, buildLesson(fromPosition, "w", /\[Result "([^"]+)"\]/.exec(pgn)![1]), fromPosition);
    expect(s.book).toBeUndefined();
    expect(yourExits([{ gameId: "y", endTime: 1, side: "w", title: "", slips: [], book: { plies: 0, moves: ["Kd2"] } }]).games).toBe(0);
  });

  it("groups games that left at the same position, most frequent first", () => {
    const list = [summaryOf("legal", "b", 3), summaryOf("hikaru", "b", 2), summaryOf("legal", "b", 1), summaryOf("club", "w", 4), summaryOf("hikaru", "w", 5)];
    list[2] = { ...list[2], gameId: "legal-2" };
    const old: GameSummary = { gameId: "old", endTime: 6, side: "w", title: "Saved before slice 4b", slips: [] };
    const { groups, counts, games: n } = yourExits([...list, old]);
    expect(n).toBe(5);
    expect(counts).toEqual({ yours: 3, theirs: 1, "ran-out": 1, stayed: 0 });
    expect(groups.map((g) => [g.exit.played, g.games.length])).toEqual([
      ["Bg4", 2],
      ["g6", 1],
    ]);
    expect(groups[0].opening).toBe("Philidor Defense");
    expect(groups[0].games.map((g) => g.gameId)).toEqual(["legal", "legal-2"]);
  });

  it("drills an exit: any book move solves it, the move you played doesn't", () => {
    const { groups } = yourExits([summaryOf("legal", "b")]);
    const p = exitPuzzle(groups[0]);
    expect(p.fen).toBe(groups[0].exit.fen);
    const book = groups[0].exit.book.map((m) => m.uci);
    expect(p.line[0]).toBe(book[0]); // the main move
    expect(p.line.length % 2).toBe(1);
    for (const uci of book) expect(judge(p, 0, p.fen, uci).ok, uci).toBe(true);
    expect(book).toEqual(expect.arrayContaining(["f8e7", "b8c6"]));
    expect(judge(p, 0, p.fen, "c8g4").ok).toBe(false); // what was played
  });

  it("keeps summaries without a review as they were", () => {
    const { pgn, review } = games.legal;
    const s = summarize("x", 1, buildLesson(review, "b", /\[Result "([^"]+)"\]/.exec(pgn)![1]));
    expect(s.book).toBeUndefined();
  });
});

describe("drill cards in the review deck", () => {
  const now = new Date(2026, 11, 8, 15, 30).getTime();
  const fen = fenAfter(["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5"]);
  const fields = openingCard({ fen, lastMove: "f8c5", answer: "d2d3", played: "h2h3", opening: "Italian Game: Giuoco Pianissimo, Canal Variation" });

  it("labels the card as an opening position, with your move and the book's", () => {
    expect(fields.kind).toBe("opening");
    expect(fields.label).toBe("4.h3");
    expect(fields.note).toBe("The book move here is 4.d3.");
    expect(fields.game).toBe("Opening drill · Italian Game: Giuoco Pianissimo, Canal Variation");
    // In review, any book move solves it; the line's move is the one shown.
    expect(judge(fields.puzzle, 0, fen, "d2d3").ok).toBe(true);
    expect(judge(fields.puzzle, 0, fen, "c2c3").ok).toBe(true);
    expect(judge(fields.puzzle, 0, fen, "h2h3").ok).toBe(false);
  });

  it("a miss adds the card for tomorrow; missing it again sends it back to tomorrow", () => {
    let deck = recordMiss([], fields, now);
    expect(deck).toHaveLength(1);
    expect(deck[0]).toMatchObject({ box: 0, due: dayAfter(now, 1), reps: 1, lapses: 1, kind: "opening" });
    expect(deckStatus(deck, now).due).toHaveLength(0);
    expect(deckStatus(deck, dayAfter(now, 1)).due).toHaveLength(1);

    // Found first try in review twice: box 2, a week out.
    deck = deck.map((c) => schedule(c, "first-try", dayAfter(now, 1)));
    deck = deck.map((c) => schedule(c, "first-try", dayAfter(now, 4)));
    expect(deck[0]).toMatchObject({ box: 2, due: dayAfter(now, 4 + INTERVALS[2]) });

    // Wrong again in a drill: same card, back to tomorrow.
    const later = dayAfter(now, 5);
    deck = recordMiss(deck, fields, later);
    expect(deck).toHaveLength(1);
    expect(deck[0]).toMatchObject({ box: 0, due: dayAfter(later, 1), lapses: 2 });
  });

  it("keeps different book moves at the same position as different cards", () => {
    const other = openingCard({ fen, lastMove: "f8c5", answer: "b2b4", played: "h2h3", opening: "Italian Game: Evans Gambit" });
    expect(other.id).not.toBe(fields.id);
    expect(recordMiss(recordMiss([], fields, now), other, now)).toHaveLength(2);
  });
});
