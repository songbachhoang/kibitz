import { describe, expect, it } from "vitest";
import { acceptRewording, factsOf } from "./reword";

const ORIGINAL = "On move 14 you played Nf3?, leaving the bishop on e7 loose. 14...Qb6 would have kept the balance.";
const GOOD = "Move 14 was where it slipped: Nf3? left your bishop on e7 loose, while 14...Qb6 kept things level.";

describe("factsOf", () => {
  it("collects moves with their marks, numbers, pieces and sides", () => {
    expect([...factsOf(ORIGINAL)].sort()).toEqual(["move:Nf3?", "move:Qb6", "move:e7", "n:14", "w:bishop"].sort());
  });
  it("reads castling, captures, promotions and checks as moves, keeping marks but not check signs", () => {
    expect([...factsOf("O-O-O, then exd5 and e8=Q+ with Black, and 43.Nb5+! won")].sort()).toEqual(
      ["move:O-O-O", "move:exd5", "move:e8=Q", "move:Nb5!", "n:43", "w:black", "w:won"].sort(),
    );
  });
});

describe("acceptRewording", () => {
  it("keeps a rewrite that carries the same facts", () => {
    expect(acceptRewording(ORIGINAL, GOOD)).toBe(GOOD);
  });
  it("strips quotes the model wraps around its answer", () => {
    expect(acceptRewording(ORIGINAL, `"${GOOD}"`)).toBe(GOOD);
  });
  it("falls back when a move changes, or loses its mark", () => {
    expect(acceptRewording(ORIGINAL, GOOD.replace("Qb6", "Qa5"))).toBe(ORIGINAL);
    expect(acceptRewording(ORIGINAL, GOOD.replace("Nf3?", "Nf3"))).toBe(ORIGINAL);
  });
  it("falls back when a move is dropped or added", () => {
    expect(acceptRewording(ORIGINAL, "On move 14 you played Nf3?, leaving the bishop on e7 loose, which was a shame.")).toBe(ORIGINAL);
    expect(acceptRewording(ORIGINAL, ORIGINAL + " After Rd1 it is worse.")).toBe(ORIGINAL);
  });
  it("falls back when a number or piece changes", () => {
    expect(acceptRewording(ORIGINAL, GOOD.replace("Move 14", "Move 15"))).toBe(ORIGINAL);
    expect(acceptRewording(ORIGINAL, GOOD.replace("bishop", "knight"))).toBe(ORIGINAL);
  });
  it("falls back when a negation appears or disappears", () => {
    const o = "Your king was not safe after h4.";
    expect(acceptRewording(o, "Your king was safe enough after h4.")).toBe(o);
    expect(acceptRewording("After h4 your king was safe.", "After h4 your king wasn’t safe.")).toBe("After h4 your king was safe.");
  });
  it("falls back on lists, headings, empty or far longer answers", () => {
    expect(acceptRewording(ORIGINAL, "")).toBe(ORIGINAL);
    expect(acceptRewording(ORIGINAL, null)).toBe(ORIGINAL);
    expect(acceptRewording(ORIGINAL, `- ${ORIGINAL}`)).toBe(ORIGINAL);
    expect(acceptRewording(ORIGINAL, `${ORIGINAL}\n${ORIGINAL}`)).toBe(ORIGINAL);
    expect(acceptRewording(ORIGINAL, `${ORIGINAL} ${ORIGINAL}`)).toBe(ORIGINAL);
  });

  // Real answers from Apple's on-device model (macOS 27.2) on the sample games' notes.
  it("rejects the model's real slips: first person, a changed result, a dropped mark, filler", () => {
    const won = "You went into the middlegame about equal, and the game was decided there. It turned on 26.f4?. Your best moment: 43.Nb5+!. You won.";
    expect(acceptRewording(won, "We were in the middlegame feeling pretty even, and that’s where it all came down. Everything shifted with 26.f4?. My best moment came at 43.Nb5+ and I just won.")).toBe(won);
    const lost = "You went into the middlegame about equal, and the game was decided there. It turned on these moves: 26…e5?, 42…Bxd5??. You lost.";
    expect(acceptRewording(lost, "Things got tricky in the middlegame and it all came down to these moments: 26…e5?, and then 42…Bxd5??. That’s when you started to fall behind.")).toBe(lost);
    const swing = "You went into the middlegame about equal, and the game was decided there. It turned on these moves: 15…g4?, 18…Rxh2+??, 20…Qxg4+?. Your best moment: 13…Nxd5!. You won.";
    expect(acceptRewording(swing, "The middlegame was about equal, and it was decided there, on 15…g4?, 18…Rxh2+?? and 20…Qxg4+, while your best moment was 13…Nxd5!. You won.")).toBe(swing);
    const drop = "26.f4? Your winning chances drop from 47% to 33%. Rxb3 was better: it keeps the pawns in front of your king.";
    expect(acceptRewording(drop, "You’re down from 47% to 33% winning chances after 26.f4? Really? Rxb3 was the smarter move—it keeps the pawns in front of your king.")).toBe(drop);
  });
  it("keeps the model's real good answers", () => {
    const o = "5…Qxg2! The only good move here. The next best, Qh4, drops your chances from 95% to 16%.";
    const r = "5…Qxg2! is the only good move here. The next best, Qh4, drops your chances from 95% to 16%.";
    expect(acceptRewording(o, r)).toBe(r);
  });
});
