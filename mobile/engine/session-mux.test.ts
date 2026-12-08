import { describe, expect, it } from 'vitest';
import { SessionMux } from './session-mux';

function setup() {
  const sent: string[] = [];
  const mux = new SessionMux((cmd) => sent.push(cmd));
  const open = () => {
    const lines: string[] = [];
    const fails: string[] = [];
    const t = mux.open();
    t.onLine((l) => lines.push(l));
    t.onFail((r) => fails.push(r));
    return { t, lines, fails };
  };
  return { mux, sent, open };
}

describe('SessionMux', () => {
  it('passes commands and lines straight through for one session', () => {
    const { mux, sent, open } = setup();
    const a = open();
    a.t.send('uci');
    mux.feed(['id name Stockfish 19', 'uciok']);
    expect(sent).toEqual(['uci']);
    expect(a.lines).toEqual(['id name Stockfish 19', 'uciok']);
  });

  it('fails the previous session when a new one opens', () => {
    const { open } = setup();
    const a = open();
    open();
    expect(a.fails).toEqual(['replaced']);
  });

  it('stops a search left running and keeps its output from the next session', () => {
    const { mux, sent, open } = setup();
    const a = open();
    a.t.send('position fen x');
    a.t.send('go depth 14');
    a.t.close();
    expect(sent.at(-1)).toBe('stop');

    const b = open();
    b.t.send('uci'); // held until the old search ends
    expect(sent).toEqual(['position fen x', 'go depth 14', 'stop']);
    mux.feed(['info depth 9 multipv 1 score cp 20 pv e2e4', 'bestmove e2e4']);
    expect(a.lines).toEqual([]);
    expect(b.lines).toEqual([]);
    expect(sent.at(-1)).toBe('uci');

    mux.feed(['uciok']);
    expect(b.lines).toEqual(['uciok']);
  });

  it('sends nothing for a session that is gone', () => {
    const { sent, open } = setup();
    const a = open();
    open();
    a.t.send('go depth 14');
    expect(sent).toEqual([]);
  });

  it('does not stop when nothing is searching', () => {
    const { mux, sent, open } = setup();
    const a = open();
    a.t.send('go depth 1');
    mux.feed(['bestmove e2e4']);
    a.t.close();
    open();
    expect(sent).toEqual(['go depth 1']);
  });

  it('drops held commands of a session that ends before the old search does', () => {
    const { mux, sent, open } = setup();
    const a = open();
    a.t.send('go depth 20');
    a.t.close();
    const b = open();
    b.t.send('uci');
    b.t.close();
    const c = open();
    c.t.send('isready');
    mux.feed(['bestmove e2e4']);
    expect(sent).toEqual(['go depth 20', 'stop', 'isready']);
  });

  it('fails every session once the engine has failed', async () => {
    const { mux, open } = setup();
    const a = open();
    mux.fail('no network');
    expect(a.fails).toEqual(['no network']);
    const b = open();
    await Promise.resolve();
    expect(b.fails).toEqual(['no network']);
  });
});
