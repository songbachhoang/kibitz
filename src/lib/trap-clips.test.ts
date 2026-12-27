import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { Chess } from "chess.js";
import { describe, expect, it } from "vitest";
import { CLIP_ROW, CLIP_WORDS, clipDodge, clipKey, clipMoves, clipRows } from "./trap-clips";
import made from "./trap-clips.made.json";
import { TRAPS, trapLine } from "./traps";

const folder = join(__dirname, "../../public/clips");

describe("trap clips", () => {
  it("has words for every trap and no others", () => {
    expect(Object.keys(CLIP_WORDS).sort()).toEqual(TRAPS.map((t) => t.id).sort());
  });

  it("has a video for every trap and no others", () => {
    expect(readdirSync(folder).sort()).toEqual(TRAPS.map((t) => `${t.id}.mp4`).sort());
  });

  for (const t of TRAPS) {
    describe(t.name, () => {
      const { moves, lead } = clipMoves(t);
      const words = CLIP_WORDS[t.id];

      it("fits its words over the board", () => {
        for (const said of [words.tempt, words.end]) {
          const rows = clipRows(said);
          expect(rows.length, said).toBeLessThanOrEqual(2);
          for (const row of rows) expect(row.length, row).toBeLessThanOrEqual(CLIP_ROW);
        }
        // One smaller row under them.
        for (const said of [t.opening.split(":")[0], clipDodge(t)]) expect(said.length, said).toBeLessThanOrEqual(CLIP_ROW + 4);
      });

      it("says checkmate only when it is, and on the right move", () => {
        const last = moves.at(-1)!;
        const mate = new Chess(last.after).isCheckmate();
        expect(/checkmate/i.test(words.end), words.end).toBe(mate);
        const on = words.end.match(/on move (\d+)/);
        if (on) expect(Number(on[1])).toBe(Math.ceil(moves.length / 2));
        const at = words.end.match(/^Checkmate on ([a-h][1-8])$|Checkmate on ([a-h][1-8])\./);
        if (at) expect(last.uci.slice(2, 4)).toBe(at[1] ?? at[2]);
      });

      it("plays the trap's own moves, the mistake last before the punish", () => {
        const l = trapLine(t);
        expect(lead).toBe(l.ply);
        expect(moves.map((m) => m.uci)).toEqual([...l.ucis, ...l.punish.map((m) => m.uci), ...l.then.map((m) => m.uci)]);
        expect(moves[lead - 1].after).toBe(l.fens.at(-1));
      });

      it("ends on a move that can be played", () => {
        const san = clipDodge(t).match(/^Play \d+(?:\.|…)(\S+) instead$/)?.[1];
        if (t.instead) expect(new Chess(moves[lead - 1].before).move(san!).san).toBe(san);
        else expect(san).toBeUndefined();
      });

      it("has an up-to-date video (npm run clips)", () => {
        expect((made as Record<string, string>)[t.id]).toBe(clipKey(t));
        const file = join(folder, `${t.id}.mp4`);
        expect(existsSync(file)).toBe(true);
        const kb = statSync(file).size / 1024;
        expect(kb).toBeGreaterThan(50);
        expect(kb).toBeLessThan(800);
      });
    });
  }
});
