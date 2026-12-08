import { StockfishNative } from '@/modules/stockfish-native';
import { Engine, type EngineTransport } from '@lib/uci';
import * as React from 'react';
import { SessionMux } from './session-mux';

// On iOS and Android, Stockfish 19 is compiled into the app (modules/stockfish-native) and searches
// on up to 4 threads. Metro picks this file over native-engine.tsx in both apps, so the WebView engine
// and its 99 MB .wasm ship only on the web. Same API as native-engine.tsx (checked at the bottom).

export type EngineKind = 'full' | 'lite';

const THREADS = StockfishNative?.info().threads ?? 1;

const state = {
  mux: null as SessionMux | null,
  startedAt: 0,
  loadMs: null as number | null,
  error: null as string | null,
  started: false,
  listeners: new Set<() => void>(),
};

function changed() {
  state.listeners.forEach((l) => l());
}

/** Starts the engine the first time any screen needs it; it then runs for the life of the app. */
function mux(): SessionMux {
  if (state.mux) return state.mux;
  // Commands wait here until the engine is up (on Android, the first launch unpacks its network).
  const waiting: string[] = [];
  const m = new SessionMux((cmd) => (state.started ? StockfishNative?.send(cmd) : waiting.push(cmd)));
  state.mux = m;
  state.startedAt = Date.now();
  if (!StockfishNative) {
    state.error = 'Stockfish isn’t built into this app.';
    m.fail(state.error);
    return m;
  }
  StockfishNative.addListener('onLines', ({ lines }) => {
    if (state.loadMs === null && lines.some((l) => l.startsWith('readyok'))) {
      state.loadMs = Date.now() - state.startedAt;
      changed();
    }
    m.feed(lines);
  });
  const native = StockfishNative;
  const failed = (error: string) => {
    state.error = error;
    m.fail(error);
    changed();
  };
  Promise.resolve(native.start()).then((error) => {
    if (error) return failed(error);
    // Loads the network now rather than at the first search, and times it. Sent around the mux: a
    // session waits for "uciok" first, which comes out after this "readyok", so it can't mistake it.
    native.send('isready');
    state.started = true;
    waiting.splice(0).forEach((cmd) => native.send(cmd));
  }, (e: unknown) => failed(`The engine couldn’t start: ${e instanceof Error ? e.message : String(e)}`));
  return m;
}

function nativeTransport(): EngineTransport {
  return mux().open();
}

/** Stockfish on this phone. */
export function createNativeEngine(multiPv = 2) {
  // A slow first start (Android unpacking the network) mustn't read as a dead engine.
  return new Engine(nativeTransport(), multiPv, state.started ? 20_000 : 60_000);
}

/** Always the full network here: part of the eval cache's key, the same as the WebView engine's. */
export function engineKind(): EngineKind {
  return 'full';
}

/** Which engine runs reviews, on how many threads, and how long it took to load its network. */
export function useEngineInfo() {
  const [, tick] = React.useState(0);
  React.useEffect(() => {
    const l = () => tick((n) => n + 1);
    state.listeners.add(l);
    return () => {
      state.listeners.delete(l);
    };
  }, []);
  return {
    kind: 'full' as EngineKind,
    name: 'Stockfish 19',
    loaded: state.loadMs !== null,
    loadMs: state.loadMs,
    fellBack: null as string | null,
    error: state.error,
    threads: THREADS,
  };
}

/** Starts the engine when the app opens (it loads in well under a second), so the first review doesn't wait. */
export function EngineHost() {
  React.useEffect(() => {
    mux();
  }, []);
  return <></>;
}

void ({ createNativeEngine, engineKind, useEngineInfo, EngineHost } satisfies typeof import('./native-engine'));
