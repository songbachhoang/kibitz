import { describe, expect, it } from "vitest";
import { Chess } from "chess.js";
import { buildLesson, trapFor } from "./lesson";
import { getOpening } from "./opening-plans";
import { parseGame } from "./pgn";
import { judge, solution } from "./practice";
import { findTraps, numberedFrom, trapCheck, trapKey, trapLine, trapPuzzle, TRAPS } from "./traps";
import fixtures from "./__fixtures__/reviews.json";
import type { MoveReview, Review, Side } from "./types";

const games = fixtures as unknown as Record<string, { pgn: string; review: Review }>;

/** A bare review (no engine data) of a PGN or a move list: enough for trap detection. */
function reviewOf(pgnOrMoves: string): Pick<Review, "moves" | "evals"> {
  const { moves, fens } = parseGame(pgnOrMoves);
  return {
    evals: fens.map((fen) => ({ fen, pv: [], depth: 0 })),
    moves: moves.map((m, i) => ({ ply: i + 1, san: m.san, uci: m.lan, color: m.color }) as MoveReview),
  };
}

const hitsOf = (pgn: string) => {
  const { moves, fens } = parseGame(pgn);
  return findTraps(
    fens,
    moves.map((m) => m.lan),
  );
};

const SAN = String.raw`(?:O-O(?:-O)?|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?)[+#]?`;

/**
 * The numbered moves in an explanation that can't be played: "11.Bxf7 is mate" when it's move 10, or
 * a "mate" that isn't one. A move may start from the trap's line, from a move the text gave earlier,
 * or one unnamed reply after either ("Black answers the check, and 4.Qxh8…").
 */
function wrongMoves(line: string[], text: string): string[] {
  const at: string[][] = [[new Chess().fen()]];
  const add = (ply: number, fen: string) => (at[ply] ??= []).push(fen);
  const play = (fen: string, san: string) => {
    const c = new Chess(fen);
    try {
      c.move(san);
      return c;
    } catch {
      return undefined;
    }
  };
  line.forEach((san, i) => add(i + 1, play(at[i][0], san)!.fen()));
  const wrong: string[] = [];
  for (const m of text.matchAll(new RegExp(String.raw`(\d+)(\.|…)(${SAN}(?: ${SAN})*)( is mate)?`, "g"))) {
    let ply = 2 * Number(m[1]) - (m[2] === "." ? 1 : 0);
    const sans = m[3].split(" ");
    sans.forEach((san, k) => {
      const mate = san.endsWith("#") || (!!m[4] && k === sans.length - 1);
      const works = (fens: string[] = []) => fens.map((f) => play(f, san)).filter((c) => c && (!mate || c.isCheckmate()));
      let hits = works(at[ply - 1]);
      if (!hits.length) hits = works((at[ply - 2] ?? []).flatMap((f) => new Chess(f).moves().map((r) => play(f, r)!.fen())));
      if (!hits.length) wrong.push(m[0]);
      hits.forEach((c) => add(ply, c!.fen()));
      ply++;
    });
  }
  return wrong;
}

describe("the traps", () => {
  it("has the 40 traps planned, with unique ids", () => {
    expect(TRAPS.length).toBeGreaterThanOrEqual(40);
    expect(new Set(TRAPS.map((t) => t.id)).size).toBe(TRAPS.length);
  });

  it("spots a wrong move number and a mate that isn't one", () => {
    const line = "e4 e5 Qh5 Nc6 Bc4 Nf6 Qxf7#".split(" ");
    expect(wrongMoves(line, "4.Qxf7 is mate, but 3…g6 4.Qf3 Nf6 holds.")).toEqual([]);
    expect(wrongMoves(line, "5.Qxf7 is mate.")).toEqual(["5.Qxf7 is mate"]);
    expect(wrongMoves(line, "3.Bc4 is mate.")).toEqual(["3.Bc4 is mate"]);
  });

  for (const t of TRAPS) {
    describe(t.name, () => {
      it("explains it with moves that can be played", () => {
        const line = [t.moves, t.punish, t.then ?? ""].join(" ").trim().split(" ");
        expect(wrongMoves(line, [t.bait, t.point, t.avoid].join(" "))).toEqual([]);
      });

      it("plays legally, and the punish ends on the trapper's move", () => {
        const l = trapLine(t);
        expect(l.ply).toBe(t.moves.split(" ").length);
        expect(l.punish.length % 2).toBe(1);
        const end = new Chess(l.fenPunished);
        if (!end.isCheckmate()) expect(end.turn()).toBe(l.victim);
        if (t.instead) expect(() => new Chess(l.fens.at(-2)).move(t.instead!)).not.toThrow();
      });

      it("was checked by the engine as it stands (npm run traps)", () => {
        const c = trapCheck(t.id);
        expect(c, `${t.id} is missing from traps.verified.json`).toBeDefined();
        expect(c!.key).toBe(trapKey(t));
        expect(c!.depth).toBeGreaterThanOrEqual(18);
      });

      it("links to an opening page that exists", () => {
        if (t.openingId) expect(getOpening(t.openingId)).toBeDefined();
      });

      it("is a puzzle the shared board can play: trapper to move, the punish solves it", () => {
        const p = trapPuzzle(t);
        const l = trapLine(t);
        expect(new Chess(p.fen).turn()).toBe(l.trapper);
        const steps = solution(p);
        expect(steps).toHaveLength(l.punish.length);
        for (let i = 0; i < steps.length; i += 2) expect(judge(p, i, steps[i].before, steps[i].uci).ok).toBe(true);
        // The mistake's own reply squares aren't a solution: a random legal move other than the punish fails.
        const other = new Chess(p.fen).moves({ verbose: true }).find((m) => m.lan !== p.line[0] && !new Chess(m.after).isCheckmate());
        if (other) expect(judge(p, 0, p.fen, other.lan).ok).toBe(false);
      });

      it("is found in a game that follows it, and not when the victim avoids it", () => {
        const l = trapLine(t);
        const game = [...l.sans, ...l.punish.map((m) => m.san)].join(" ");
        const hit = hitsOf(game).find((h) => h.trap.id === t.id);
        expect(hit).toMatchObject({ ply: l.ply, victim: l.victim, punished: true });
        if (t.instead) {
          const avoided = [...l.sans.slice(0, -1), t.instead].join(" ");
          expect(hitsOf(avoided).some((h) => h.trap.id === t.id)).toBe(false);
        }
      });
    });
  }
});

describe("trap detection in lessons", () => {
  it("tells the victim of the Légal trap they fell for it", () => {
    const tr = trapFor(reviewOf(games.legal.pgn), "b")!;
    expect(tr).toMatchObject({ id: "legal", role: "victim", punished: true, ply: 10 });
    expect(tr.text).toBe("You fell into the Légal trap at move 5 with 5…Bxd1, and 6.Bxf7+ punished it.");
  });

  it("tells the trapper they sprang it", () => {
    const tr = trapFor(reviewOf(games.legal.pgn), "w")!;
    expect(tr.text).toBe("You sprang the Légal trap: your opponent took the bait with 5…Bxd1 and you found 6.Bxf7+.");
  });

  it("finds the Blackburne Shilling in the sample game", () => {
    const tr = trapFor(reviewOf(games.blackburne.pgn), "w")!;
    expect(tr).toMatchObject({ id: "blackburne-shilling", role: "victim", punished: true });
    expect(tr.text).toContain("at move 5 with 5.Nxf7");
  });

  it("says so when the punish was missed", () => {
    const pgn = "1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 4. Nc3 g6 5. Nxe5 Bxd1 6. Kxd1 dxe5";
    expect(trapFor(reviewOf(pgn), "b")!.text).toBe("You fell into the Légal trap at move 5 with 5…Bxd1, but your opponent missed 6.Bxf7+.");
    expect(trapFor(reviewOf(pgn), "w")!.text).toBe("Your opponent fell into the Légal trap with 5…Bxd1, but you missed 6.Bxf7+.");
  });

  it("finds a trap reached by another move order", () => {
    // The Légal position, with White's third and fourth moves swapped.
    const pgn = "1. e4 e5 2. Nf3 d6 3. Nc3 Bg4 4. Bc4 g6 5. Nxe5 Bxd1 6. Bxf7+ Ke7 7. Nd5#";
    expect(trapFor(reviewOf(pgn), "b")).toMatchObject({ id: "legal", ply: 10 });
  });

  it("stays quiet when the bait is declined", () => {
    expect(trapFor(reviewOf("1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 4. Nc3 g6 5. Nxe5 dxe5 6. Qxg4"), "b")).toBeUndefined();
  });

  it("finds nothing in the sample games that aren't traps", () => {
    for (const name of ["hikaru", "club"]) {
      const { pgn, review } = games[name];
      expect(findTraps(review.evals.map((e) => e.fen), review.moves.map((m) => m.uci)), name).toEqual([]);
      for (const side of ["w", "b"] as Side[]) expect(buildLesson(review, side, "*").trap).toBeUndefined();
      expect(hitsOf(pgn)).toEqual([]);
    }
  });

  it("puts the trap on the lessons of the two trap samples, from both sides", () => {
    for (const [name, id] of [["legal", "legal"], ["blackburne", "blackburne-shilling"]] as const) {
      const { pgn, review } = games[name];
      const result = /\[Result "([^"]+)"\]/.exec(pgn)![1];
      const roles = (["w", "b"] as Side[]).map((s) => buildLesson(review, s, result).trap);
      expect(roles.map((r) => r?.id)).toEqual([id, id]);
      expect(new Set(roles.map((r) => r!.role))).toEqual(new Set(["victim", "trapper"]));
    }
  });
});

describe("numberedFrom", () => {
  it("numbers a run of moves from any ply", () => {
    expect(numberedFrom(11, ["Bxf7+", "Ke7", "Nd5#"])).toBe("6.Bxf7+ Ke7 7.Nd5#");
    expect(numberedFrom(10, ["Bxd1", "Bxf7+"])).toBe("5…Bxd1 6.Bxf7+");
  });
});

describe("punished or not", () => {
  it("doesn't say the punish was missed when the game stopped at the mistake", () => {
    const pgn = "1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 4. Nc3 g6 5. Nxe5 Bxd1";
    expect(trapFor(reviewOf(pgn), "b")!.text).toBe("You fell into the Légal trap at move 5 with 5…Bxd1. The game stopped there; the punish was 6.Bxf7+.");
    expect(trapFor(reviewOf(pgn), "w")!.punished).toBeUndefined();
  });

  it("isn't punished when the trapper starts the line and then goes wrong", () => {
    const pgn = "1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 4. Nc3 g6 5. Nxe5 Bxd1 6. Bxf7+ Ke7 7. Bb3";
    expect(trapFor(reviewOf(pgn), "w")!.punished).toBe(false);
  });

  it("is punished when the victim leaves the line after the punish has landed", () => {
    // Dutch rook trap: 7.Qxh5+ and Black blocks with 7…Rg6 instead of taking.
    const t = trapLine(TRAPS.find((x) => x.id === "dutch-hopton")!);
    const pgn = [...t.sans, "Qxh5+", "Rg6"].join(" ");
    expect(trapFor(reviewOf(pgn), "w")!.punished).toBe(true);
  });
});
