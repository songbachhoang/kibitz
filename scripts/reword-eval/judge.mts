// Runs each model answer in <dir>/out.json through acceptRewording and prints what passed and why the rest failed.
import { readFileSync } from "node:fs";
import { acceptRewording, factsOf } from "../../src/lib/reword";
const dir = process.argv[2];
const notes: string[] = JSON.parse(readFileSync(dir + "/notes.json", "utf8"));
const out: (string | null)[] = JSON.parse(readFileSync(dir + "/out.json", "utf8"));
let ok = 0;
notes.forEach((n, i) => {
  const kept = acceptRewording(n, out[i]);
  const pass = kept !== n;
  if (pass) ok++;
  const a = factsOf(n), b = factsOf(out[i] ?? "");
  const why = !out[i] ? "blocked" : pass ? "" : `missing ${[...a].filter((f) => !b.has(f)).join(",") || "-"} | added ${[...b].filter((f) => !a.has(f)).join(",") || "-"} | ratio ${((out[i]!.length) / n.length).toFixed(2)}`;
  console.log(`${pass ? "PASS" : "FAIL"} ${why}\n  IN : ${n}\n  OUT: ${out[i]}`);
});
console.log(`\n${ok}/${notes.length} accepted`);
