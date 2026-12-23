// UCI protocol for Stockfish, shared by the web app (Web Worker) and the phone app (hidden WebView).
// It only needs a transport that can send a command line and report output lines and failures.

import { is960 } from "./chess960";

type Score = { cp?: number; mate?: number };
export type EngineLine = Score & { pv: string[]; depth: number };
export type EngineResult = { lines: EngineLine[]; best?: string };

/** How one search differs from the session's normal ones. What's left out goes back to normal. */
export type SearchOptions = {
  /** Lines to report, instead of the session's. */
  multiPv?: number;
  /** Play at about this rating instead of full strength (Stockfish takes 1320 and up). */
  elo?: number;
  /** Moves played since `fen` (UCI), so the engine knows which positions have come up before. */
  moves?: string[];
  /** The lines so far, each time the engine reports. */
  onLines?: (lines: EngineLine[]) => void;
};

export type EngineTransport = {
  send(cmd: string): void;
  /** Called with each line the engine prints. */
  onLine(cb: (line: string) => void): void;
  /** Called once if the engine can't run any more (failed to load, crashed). */
  onFail(cb: (reason: string) => void): void;
  close(): void;
};

export class Engine {
  private ready: Promise<void>;
  private queue: Promise<unknown> = Promise.resolve();
  private listener: ((line: string) => void) | null = null;
  private fail: ((e: Error) => void) | null = null;
  private dead: Error | null = null;
  private options = new Map<string, string>();
  /** The search now running. */
  private running: symbol | null = null;

  constructor(
    private transport: EngineTransport,
    private multiPv = 2,
    startTimeoutMs = 20_000,
  ) {
    transport.onLine((line) => this.listener?.(line));
    // A missing file, a WASM compile error or a crash: fail every pending wait instead of hanging.
    transport.onFail(() => this.die(new Error("engine-crashed")));
    const timeout = setTimeout(() => this.die(new Error("engine-timeout")), startTimeoutMs);
    this.ready = this.waitFor("uciok", () => this.send("uci")).then(async () => {
      this.set("MultiPV", multiPv);
      this.set("Hash", 32);
      // The phone's engine outlives a session: one that played a weaker bot must not weaken the next.
      this.set("UCI_LimitStrength", false);
      this.set("UCI_Chess960", false);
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
    this.transport.close();
  }

  private send(cmd: string) {
    this.transport.send(cmd);
  }

  /** Sets a UCI option, unless it has that value already. */
  private set(name: string, value: string | number | boolean) {
    if (this.options.get(name) === String(value)) return;
    this.options.set(name, String(value));
    this.send(`setoption name ${name} value ${value}`);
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

  /**
   * Scores come back from the side to move's point of view, as UCI defines them. With `moveTimeMs`
   * the search also stops after that long, at whatever depth it has reached.
   */
  analyse(fen: string, depth: number, moveTimeMs?: number, opts: SearchOptions = {}): Promise<EngineResult> {
    const job = this.queue.then(() => this.search(fen, depth, moveTimeMs, opts));
    this.queue = job.catch(() => undefined);
    return job;
  }

  private async search(fen: string, depth: number, moveTimeMs: number | undefined, opts: SearchOptions, cancelled?: () => boolean): Promise<EngineResult> {
    await this.ready;
    if (cancelled?.()) return { lines: [] };
    this.set("MultiPV", opts.multiPv ?? this.multiPv);
    this.set("UCI_LimitStrength", !!opts.elo);
    if (opts.elo) this.set("UCI_Elo", opts.elo);
    this.set("UCI_Chess960", is960(fen)); // castling is written as the king taking his rook, both ways
    const lines = new Map<number, EngineLine>();
    const sorted = () => [...lines.entries()].sort((a, b) => a[0] - b[0]).map(([, l]) => l);
    let best: string | undefined;
    this.send(`position fen ${fen}${opts.moves?.length ? ` moves ${opts.moves.join(" ")}` : ""}`);
    await this.waitFor(
      "bestmove",
      () => this.send(`go depth ${depth}${moveTimeMs ? ` movetime ${Math.round(moveTimeMs)}` : ""}`),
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
        opts.onLines?.(sorted());
      },
    );
    return { lines: sorted(), best };
  }

  /**
   * Live analysis: reports as the search goes deeper, until the returned function is called. Watching
   * another position right after is fine: the first search ends at once, or never starts.
   */
  watch(fen: string, depth: number, moveTimeMs: number, opts: { multiPv: number; onLines: (lines: EngineLine[]) => void; onFail?: () => void }): () => void {
    const id = Symbol();
    let stopped = false;
    const job = this.queue.then(async () => {
      if (stopped) return;
      this.running = id;
      try {
        await this.search(fen, depth, moveTimeMs, { multiPv: opts.multiPv, onLines: (l) => !stopped && opts.onLines(l) }, () => stopped);
      } finally {
        this.running = null;
      }
    });
    this.queue = job.catch(() => !stopped && opts.onFail?.());
    return () => {
      if (stopped) return;
      stopped = true;
      if (this.running === id && !this.dead) this.send("stop");
    };
  }

  terminate() {
    this.dead ??= new Error("engine-stopped");
    const pending = this.fail;
    this.listener = null;
    this.fail = null;
    this.transport.close();
    pending?.(this.dead);
  }
}
