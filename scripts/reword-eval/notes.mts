// Writes every lesson note from the sample games to <dir>/notes.json, for the rewording evaluation.
import { writeFileSync } from "node:fs";
import fixtures from "../../src/lib/__fixtures__/reviews.json" with { type: "json" };
import { buildLesson } from "../../src/lib/lesson";
import { REWORD_INSTRUCTIONS } from "../../src/lib/reword";

const dir = process.argv[2];
const notes = new Set<string>();
for (const { pgn, review } of Object.values(fixtures as any) as any[]) {
  for (const side of ["w", "b"] as const) {
    const l = buildLesson(review, side, /\[Result "([^"]+)"\]/.exec(pgn)![1]);
    l.chapters.forEach((c) => notes.add(c.text));
    l.turningPoints.forEach((t) => t.note && notes.add(t.note));
  }
}
writeFileSync(`${dir}/notes.json`, JSON.stringify([...notes]));
writeFileSync(`${dir}/instr.txt`, REWORD_INSTRUCTIONS);
console.log(`${notes.size} notes`);
