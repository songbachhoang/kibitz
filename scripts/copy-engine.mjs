// Copies the Stockfish lite single-threaded build into public/engine so the browser can load it.
import { copyFileSync, mkdirSync } from "node:fs";
const src = "node_modules/stockfish/bin";
mkdirSync("public/engine", { recursive: true });
for (const f of ["stockfish-19-lite-single.js", "stockfish-19-lite-single.wasm"]) copyFileSync(`${src}/${f}`, `public/engine/${f}`);
console.log("Stockfish copied to public/engine");
