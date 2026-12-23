import { describe, expect, it } from "vitest";
import { startFen } from "./chess960";
import { Engine, type EngineTransport } from "./uci";

// A fake engine that answers the handshake and every "go" with one line and a best move.
function fake() {
  const sent: string[] = [];
  let out: (l: string) => void = () => {};
  const reply: Record<string, string[]> = { uci: ["uciok"], isready: ["readyok"] };
  const t: EngineTransport = {
    send: (c) => {
      sent.push(c);
      const lines = c.startsWith("go") ? ["info depth 9 multipv 1 score cp 31 pv e2e4 e7e5", "bestmove e2e4"] : (reply[c] ?? []);
      queueMicrotask(() => lines.forEach((l) => out(l)));
    },
    onLine: (cb) => (out = cb),
    onFail: () => {},
    close: () => {},
  };
  return { engine: new Engine(t, 2), sent };
}

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

describe("Engine.analyse", () => {
  it("searches to a depth", async () => {
    const { engine, sent } = fake();
    const r = await engine.analyse(START, 14);
    expect(sent.at(-1)).toBe("go depth 14");
    expect(r.best).toBe("e2e4");
    expect(r.lines[0]).toMatchObject({ depth: 9, cp: 31 });
  });

  it("also stops after a time limit when given one", async () => {
    const { engine, sent } = fake();
    await engine.analyse(START, 14, 80);
    expect(sent.at(-1)).toBe("go depth 14 movetime 80");
  });

  it("plays at a rating for one search, then goes back to normal", async () => {
    const { engine, sent } = fake();
    await engine.analyse(START, 14, 80, { elo: 1500, multiPv: 1, moves: ["e2e4"] });
    expect(sent).toContain("setoption name UCI_Elo value 1500");
    expect(sent).toContain(`position fen ${START} moves e2e4`);
    const from = sent.length;
    await engine.analyse(START, 14);
    expect(sent.slice(from)).toEqual(expect.arrayContaining(["setoption name MultiPV value 2", "setoption name UCI_LimitStrength value false"]));
  });

  it("reports live, and stops when you look at another position", async () => {
    const sent: string[] = [];
    let out: (l: string) => void = () => {};
    const engine = new Engine({
      send: (c) => {
        sent.push(c);
        const say = c === "uci" ? "uciok" : c === "isready" ? "readyok" : c === "stop" ? "bestmove e2e4" : c.startsWith("go") ? "info depth 9 multipv 1 score cp 31 pv e2e4" : "";
        if (say) queueMicrotask(() => out(say));
      },
      onLine: (cb) => (out = cb),
      onFail: () => {},
      close: () => {},
    });
    const seen: string[] = [];
    const look = (name: string) => engine.watch(START, 30, 9000, { multiPv: 3, onLines: (l) => seen.push(`${name} ${l[0].pv[0]}`) });
    const rest = () => new Promise((r) => setTimeout(r, 5));
    const a = look("a");
    await rest();
    a();
    look("b")(); // passed by before it started
    const c = look("c");
    await rest();
    expect(seen).toEqual(["a e2e4", "c e2e4"]);
    expect(sent.filter((x) => x.startsWith("go"))).toHaveLength(2);
    expect(sent.filter((x) => x === "stop")).toHaveLength(1);
    c();
  });

  it("turns Chess960 castling on for its positions only", async () => {
    const { engine, sent } = fake();
    await engine.analyse(startFen(12), 14);
    expect(sent.at(-3)).toBe("setoption name UCI_Chess960 value true");
    await engine.analyse(START, 14);
    expect(sent.at(-3)).toBe("setoption name UCI_Chess960 value false");
  });

  it("always starts a session at full strength", async () => {
    const { engine, sent } = fake();
    await engine.analyse(START, 14);
    expect(sent.indexOf("setoption name UCI_LimitStrength value false")).toBeLessThan(sent.indexOf("isready"));
  });
});
