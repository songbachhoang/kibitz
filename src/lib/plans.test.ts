import { Chess } from "chess.js";
import { describe, expect, it } from "vitest";
import data from "./openings.generated.json";
import { OPENINGS, openingPlan } from "./opening-plans";
import { bookPrefix, START_FEN } from "./openings";
import { detect, mainStructure, planFor, STRUCTURES } from "./structures";

const fensOf = (san: string, from = START_FEN) => {
  const c = new Chess(from);
  const fens = [c.fen()];
  for (const m of san.split(" ")) {
    c.move(m);
    fens.push(c.fen());
  }
  return fens;
};
const after = (san: string) => fensOf(san).at(-1)!;

describe("pawn structures", () => {
  it("recognises each structure's own example", () => {
    for (const s of STRUCTURES) {
      expect(new Chess(s.example.fen).fen()).toBeTruthy();
      expect(detect(s.example.fen)?.id, s.id).toBe(s.id);
    }
  });

  it("finds structures in real opening lines, with the right owner", () => {
    // Caro-Kann Panov: White's isolated d-pawn.
    expect(detect(after("e4 c6 d4 d5 exd5 cxd5 c4 Nf6 Nc3 e6 Nf3 Be7 cxd5 Nxd5"))).toEqual({ id: "iqp", owner: "w" });
    // Queen's Gambit Exchange: the Carlsbad.
    expect(detect(after("d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 c6 e3"))).toEqual({ id: "carlsbad", owner: "w" });
    // Open Sicilian (Najdorf).
    expect(detect(after("e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6"))).toEqual({ id: "open-sicilian", owner: "w" });
    // Accelerated Dragon, Maroczy bind.
    expect(detect(after("e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6 c4"))).toEqual({ id: "maroczy", owner: "w" });
    // French Advance.
    expect(detect(after("e4 e6 d4 d5 e5"))).toEqual({ id: "french-chain", owner: "w" });
    // King's Indian, closed centre.
    expect(detect(after("d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5"))).toEqual({ id: "kid-chain", owner: "w" });
    // Dutch Stonewall: Black owns it.
    expect(detect(after("d4 f5 g3 Nf6 Bg2 e6 Nf3 d5 O-O Bd6 c4 c6"))).toEqual({ id: "stonewall", owner: "b" });
    // Tarrasch French with ...exd5 and ...c5xd4: Black's isolated d-pawn.
    expect(detect("r1bqkb1r/pp3ppp/2n2n2/3p4/8/5N2/PPP2PPP/RNBQKB1R w KQkq - 0 1")).toEqual({ id: "iqp", owner: "b" });
  });

  it("names nothing when there's no clear structure", () => {
    expect(detect(START_FEN)).toBeUndefined();
    expect(detect(after("e4 e5 Nf3 Nc6 Bc4"))).toBeUndefined();
  });

  it("gives each side its own plan", () => {
    const iqp = { id: "iqp" as const, owner: "w" as const };
    expect(planFor(iqp, "w")[0]).toMatch(/actively/);
    expect(planFor(iqp, "b")[0]).toMatch(/Blockade/);
    expect(planFor({ id: "open-centre", owner: "both" }, "b")[0]).toMatch(/Develop/);
  });

  it("picks the structure that held longest, from where it started", () => {
    const fens = fensOf("d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 c6 e3 Be7 Bd3 O-O Qc2 Nbd7 Nf3 Re8 O-O Nf8");
    expect(mainStructure(fens)).toMatchObject({ id: "carlsbad", owner: "w", from: 10 }); // after 5...c6
    expect(mainStructure(fens.slice(0, 13))).toBeUndefined(); // only 3 plies of it
  });
});

describe("opening plans", () => {
  const names = Object.values(data.names as Record<string, string>).map((n) => n.slice(4));

  it("every plan's main line reaches an opening the plan covers", () => {
    for (const o of OPENINGS) {
      const { opening } = bookPrefix(fensOf(o.moves));
      expect(opening, o.id).toBeTruthy();
      expect(openingPlan(opening!.name)?.id, `${o.id}: ${opening!.name}`).toBe(o.id);
    }
  });

  it("every name it covers is a real Lichess opening", () => {
    for (const o of OPENINGS) for (const n of o.names) expect(names.some((x) => x === n || x.startsWith(n)), n).toBe(true);
  });

  it("links to structures that exist and has a plan for both sides", () => {
    const ids = new Set(STRUCTURES.map((s) => s.id));
    for (const o of OPENINGS) {
      for (const s of o.structures ?? []) expect(ids.has(s), `${o.id} → ${s}`).toBe(true);
      expect(o.white.length).toBeGreaterThan(0);
      expect(o.black.length).toBeGreaterThan(0);
    }
    expect(new Set(OPENINGS.map((o) => o.id)).size).toBe(OPENINGS.length);
  });

  it("matches games to the most specific plan", () => {
    expect(openingPlan("Italian Game: Blackburne-Kostić Gambit")?.id).toBe("italian");
    expect(openingPlan("King's Gambit Accepted: Mason-Keres Gambit")?.id).toBe("kings-gambit");
    expect(openingPlan("Queen's Gambit Accepted")?.id).toBe("qga");
    expect(openingPlan("Semi-Slav Defense: Meran Variation")?.id).toBe("semi-slav");
    expect(openingPlan("Slav Defense: Exchange Variation")?.id).toBe("slav");
    expect(openingPlan("Queen's Pawn Game: London System, with e6")?.id).toBe("london");
    expect(openingPlan("Queen's Pawn Game: Colle System")).toBeUndefined();
    expect(openingPlan("Neo-Grünfeld Defense")).toBeUndefined();
  });
});

describe("a lesson's plans", () => {
  it("gives the opening's plan and the structure's, for the side you played", async () => {
    const { plansFor } = await import("./lesson");
    const fens = fensOf("d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 c6 e3 Be7 Bd3 O-O Qc2 Nbd7 Nf3 Re8 O-O Nf8");
    const review = {
      opening: { eco: "D36", name: "Queen's Gambit Declined: Exchange Variation, Reshevsky Variation" },
      bookPlies: 8,
      moves: [],
      evals: fens.map((fen) => ({ fen })),
    } as unknown as Parameters<typeof plansFor>[0];
    const white = plansFor(review, "w");
    expect(white.opening?.id).toBe("qgd");
    expect(white.structure).toMatchObject({ id: "carlsbad", fromMove: 5, yours: true });
    expect(white.structure?.plan[0]).toMatch(/minority attack/);
    const black = plansFor(review, "b");
    expect(black.structure?.yours).toBe(false);
    expect(black.opening?.plan[0]).toMatch(/Develop/);
  });
});
