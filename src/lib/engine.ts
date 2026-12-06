"use client";

// Stockfish 19 lite, single-threaded: runs on the player's device, so a review costs us nothing.
// The files are copied from node_modules/stockfish/bin into public/engine by scripts/copy-engine.mjs.
const ENGINE_URL = "/engine/stockfish-19-lite-single.js";

type Score = { cp?: number; mate?: number };
export type EngineLine = Score & { pv: string[]; depth: number };
export type EngineResult = { lines: EngineLine[]; best?: string };

export class Engine {
  private worker: Worker;
  private ready: Promise<void>;
  private queue: Promise<unknown> = Promise.resolve();
  private listener: ((line: string) => void) | null = null;
  private fail: ((e: Error) => void) | null = null;
  private dead: Error | null = null;

  constructor(multiPv = 2, startTimeoutMs = 20_000) {
    this.worker = new Worker(ENGINE_URL);
    this.worker.onmessage = (e: MessageEvent<string>) => this.listener?.(String(e.data));
    // A missing file, a WASM compile error or a crash inside the worker: fail every pending wait instead of hanging.
    this.worker.onerror = (e) => {
      e.preventDefault();
      this.die(new Error("engine-crashed"));
    };
    this.worker.onmessageerror = () => this.die(new Error("engine-crashed"));
    const timeout = setTimeout(() => this.die(new Error("engine-timeout")), startTimeoutMs);
    this.ready = this.waitFor("uciok", () => this.send("uci")).then(async () => {
      this.send(`setoption name MultiPV value ${multiPv}`);
      this.send("setoption name Hash value 32");
      await this.waitFor("readyok", () => this.send("isready"));
      clearTimeout(timeout);
    });
    this.ready.catch(() => clearTimeout(timeout));
  }

  private die(err: Error) {
    if (this.dead) return;
    this.dead = err;
    this.listener = null;
    this.fail?.(err);
    this.fail = null;
    this.worker.terminate();
  }

  private send(cmd: string) {
    this.worker.postMessage(cmd);
  }

  private waitFor(token: string, start: () => void, onLine?: (l: string) => void) {
    return new Promise<void>((resolve, reject) => {
      if (this.dead) return reject(this.dead);
      this.fail = reject;
      this.listener = (line) => {
        onLine?.(line);
        if (line.startsWith(token)) {
          this.listener = null;
          this.fail = null;
          resolve();
        }
      };
      start();
    });
  }

  /** Scores come back from the side to move's point of view, as UCI defines them. */
  analyse(fen: string, depth: number): Promise<EngineResult> {
    const job = this.queue.then(async () => {
      await this.ready;
      const lines = new Map<number, EngineLine>();
      let best: string | undefined;
      this.send(`position fen ${fen}`);
      await this.waitFor(
        "bestmove",
        () => this.send(`go depth ${depth}`),
        (line) => {
          if (line.startsWith("bestmove")) {
            const m = line.split(" ")[1];
            best = m && m !== "(none)" ? m : undefined;
            return;
          }
          if (!line.startsWith("info") || !line.includes(" pv ") || /bound/.test(line)) return;
          const d = Number(/ depth (\d+)/.exec(line)?.[1] ?? 0);
          const k = Number(/ multipv (\d+)/.exec(line)?.[1] ?? 1);
          const cp = / score cp (-?\d+)/.exec(line);
          const mate = / score mate (-?\d+)/.exec(line);
          const pv = line.split(" pv ")[1].trim().split(/\s+/);
          lines.set(k, { depth: d, pv, cp: cp ? Number(cp[1]) : undefined, mate: mate ? Number(mate[1]) : undefined });
        },
      );
      return { lines: [...lines.entries()].sort((a, b) => a[0] - b[0]).map(([, l]) => l), best };
    });
    this.queue = job.catch(() => undefined);
    return job;
  }

  terminate() {
    this.dead ??= new Error("engine-stopped");
    this.listener = null;
    this.fail = null;
    this.worker.terminate();
  }
}
