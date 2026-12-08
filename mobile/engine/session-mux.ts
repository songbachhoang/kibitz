import type { EngineTransport } from '../../src/lib/uci';

// The native engine is one Stockfish for the whole app, but every review (or endgame game) talks to
// it as if it had its own: one session at a time, and opening a new one ends the last. A session
// that ends mid-search leaves a search running; its output must not reach the next session, so the
// mux stops it and holds the new session's commands until that search's "bestmove" has come out.
//
// No React Native imports: the root vitest run tests this file directly.

type Session = {
  onLine?: (line: string) => void;
  onFail?: (reason: string) => void;
  held: string[];
};

export class SessionMux {
  private current: Session | null = null;
  private searching = 0; // "go"s sent whose "bestmove" hasn't come out yet
  private stale = 0; // of those, the ones started by sessions that have ended
  private failure: string | null = null;

  constructor(private send: (cmd: string) => void) {}

  /** The engine can't run (it failed to start): every session fails at once. */
  fail(reason: string) {
    this.failure = reason;
    const s = this.current;
    this.current = null;
    s?.onFail?.(reason);
  }

  /** Lines the engine printed, in order. */
  feed(lines: string[]) {
    for (const line of lines) {
      const bestmove = line.startsWith('bestmove');
      if (bestmove && this.searching > 0) this.searching--;
      if (this.stale > 0) {
        if (bestmove) {
          this.stale--;
          if (this.stale === 0) this.release();
        }
        continue; // the end of a search nobody is waiting for
      }
      this.current?.onLine?.(line);
    }
  }

  open(): EngineTransport {
    this.end('replaced');
    const session: Session = { held: [] };
    if (this.failure) {
      const reason = this.failure;
      // Engine registers onFail first thing; failing right away would come before that.
      return {
        send: () => {},
        onLine: () => {},
        onFail: (cb) => void Promise.resolve().then(() => cb(reason)),
        close: () => {},
      };
    }
    this.current = session;
    return {
      send: (cmd) => {
        if (this.current !== session) return;
        if (this.stale > 0) session.held.push(cmd);
        else this.dispatch(cmd);
      },
      onLine: (cb) => {
        session.onLine = cb;
      },
      onFail: (cb) => {
        session.onFail = cb;
      },
      close: () => {
        if (this.current === session) this.end(null);
      },
    };
  }

  private dispatch(cmd: string) {
    if (/^go\b/.test(cmd)) this.searching++;
    this.send(cmd);
  }

  /** End the current session; a search it left running is stopped and its output dropped. */
  private end(reason: string | null) {
    const s = this.current;
    if (!s) return;
    this.current = null;
    if (this.searching > this.stale) {
      this.stale = this.searching;
      this.send('stop');
    }
    if (reason) s.onFail?.(reason);
  }

  /** The last stale search is over: send what the current session asked for meanwhile. */
  private release() {
    const s = this.current;
    if (!s) return;
    const held = s.held;
    s.held = [];
    held.forEach((cmd) => this.dispatch(cmd));
  }
}
