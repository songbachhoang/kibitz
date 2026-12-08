import { Engine, type EngineTransport } from '@lib/uci';
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import * as React from 'react';
import { StyleSheet, View } from 'react-native';
import WebView, { type WebViewMessageEvent } from 'react-native-webview';
import { ENGINE_HOST_HTML } from './host-html';

// One hidden WebView hosts Stockfish for the whole app. Each review gets a fresh engine (a new worker
// inside that page); the .wasm is read and handed over once per page load.
//
// Reviews use the full-strength network (99 MB). If it can't load — the page fails to build it, or
// the OS kills the page for memory while it loads — the app falls back to the 1.8 MB lite network.

export type EngineKind = 'full' | 'lite';

const ASSETS: Record<EngineKind, number> = {
  full: require('@/assets/engine/stockfish-full.wasm'),
  lite: require('@/assets/engine/stockfish-lite.wasm'),
};
const CHUNK = 3 * 1024 * 1024; // bytes read and sent per message (4 MB as base64)

type Session = {
  onLine?: (line: string) => void;
  onFail?: (reason: string) => void;
};

type HostState = 'waiting' | 'loading' | 'loaded' | 'failed';

const bridge = {
  view: null as WebView | null,
  kind: 'full' as EngineKind,
  state: 'waiting' as HostState,
  failure: null as string | null,
  loadMs: null as number | null,
  queue: [] as string[],
  session: null as Session | null,
  ack: null as (() => void) | null,
  gen: 0, // bumped on every page (re)load, so a load still running for an old page stops
  answered: false, // the loaded network has replied to "uci" at least once
  listeners: new Set<() => void>(),
};

/** Forget the current page: stop any load in flight for it (it checks `gen`) and unblock its wait. */
function resetPage() {
  bridge.gen++;
  const a = bridge.ack;
  bridge.ack = null;
  a?.();
}

function changed() {
  bridge.listeners.forEach((l) => l());
}

function inject(js: string) {
  bridge.view?.injectJavaScript(`${js};true;`);
}

function run(js: string) {
  if (bridge.state === 'loaded') inject(js);
  else bridge.queue.push(js);
}

function fail(reason: string) {
  const s = bridge.session;
  bridge.session = null;
  // Stop the broken worker; the next engine starts a fresh one.
  if (bridge.state === 'loaded') inject('__kibitzStop()');
  s?.onFail?.(reason);
}

/** Reload the page with the lite network after the full one failed to load. */
function fallBackToLite(reason: string) {
  bridge.kind = 'lite';
  bridge.state = 'waiting';
  bridge.failure = reason;
  resetPage();
  changed();
  bridge.view?.reload(); // the queued start of the current engine replays once lite has loaded
}

function nativeTransport(): EngineTransport {
  bridge.session?.onFail?.('replaced');
  const session: Session = {};
  bridge.session = session;
  // A failed load gets one fresh try per new engine.
  if (bridge.state === 'failed') {
    bridge.state = 'waiting';
    bridge.queue = [];
    resetPage();
    bridge.view?.reload();
  }
  run('__kibitzStart()');
  return {
    send: (cmd) => {
      if (bridge.session === session) run(`__kibitzSend(${JSON.stringify(cmd)})`);
    },
    onLine: (cb) => {
      session.onLine = cb;
    },
    onFail: (cb) => {
      session.onFail = cb;
    },
    close: () => {
      if (bridge.session !== session) return;
      bridge.session = null;
      run('__kibitzStop()');
    },
  };
}

/** Stockfish on this phone. Needs <EngineHost /> mounted once near the root of the app. */
export function createNativeEngine(multiPv = 2) {
  // The full network can take several seconds to hand over on first use.
  return new Engine(nativeTransport(), multiPv, 90_000);
}

/** The network reviews run on now ('full', or 'lite' after a fallback): part of the eval cache's key. */
export function engineKind(): EngineKind {
  return bridge.kind;
}

/** Which network the engine is running, and how long it took to load. */
export function useEngineInfo() {
  const [, tick] = React.useState(0);
  React.useEffect(() => {
    const l = () => tick((n) => n + 1);
    bridge.listeners.add(l);
    return () => {
      bridge.listeners.delete(l);
    };
  }, []);
  return {
    kind: bridge.kind,
    name: bridge.kind === 'full' ? 'Stockfish 19' : 'Stockfish 19 lite',
    loaded: bridge.state === 'loaded',
    loadMs: bridge.loadMs,
    fellBack: bridge.kind === 'lite' ? bridge.failure : null,
    error: bridge.state === 'failed' ? bridge.failure : null,
    threads: 1, // WebAssembly Stockfish runs single-threaded here
  };
}

/** Bytes → base64, in slices small enough for String.fromCharCode. */
function toBase64(bytes: Uint8Array) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000) as unknown as number[]);
  return btoa(bin);
}

/**
 * Hands the .wasm to the page a few MB at a time, waiting for each piece to be taken, so neither the
 * app nor the page ever holds the whole 99 MB file as one string. Stops if the page reloads.
 */
async function load(kind: EngineKind, gen: number) {
  const started = Date.now();
  const [asset] = await Asset.loadAsync(ASSETS[kind]);
  if (!asset.localUri) throw new Error('engine file missing');
  const file = new File(asset.localUri);
  const size = file.size ?? 0;
  const live = () => bridge.gen === gen;
  if (!live()) return;
  inject(`__kibitzBegin(${JSON.stringify(kind)})`);
  const handle = file.open();
  try {
    for (let done = 0; done < size; ) {
      if (!live()) return;
      const bytes = handle.readBytes(Math.min(CHUNK, size - done));
      if (!bytes.length) throw new Error('engine file ended early');
      done += bytes.length;
      const ack = new Promise<void>((resolve) => (bridge.ack = resolve));
      inject(`__kibitzChunk(${JSON.stringify(toBase64(bytes))}); window.ReactNativeWebView.postMessage('{"t":"ack"}')`);
      await ack;
    }
  } finally {
    handle.close();
  }
  if (!live()) return;
  bridge.loadMs = Date.now() - started;
  inject('__kibitzEnd()');
}

export function EngineHost() {
  const ref = React.useRef<WebView>(null);

  const onMessage = React.useCallback((e: WebViewMessageEvent) => {
    let msg: { t: string; lines?: string[]; reason?: string };
    try {
      msg = JSON.parse(e.nativeEvent.data);
    } catch {
      return;
    }
    if (msg.t === 'ack') {
      const a = bridge.ack;
      bridge.ack = null;
      a?.();
    } else if (msg.t === 'lines') {
      const s = bridge.session;
      if (!bridge.answered && msg.lines?.some((l) => l.startsWith('uciok'))) bridge.answered = true;
      msg.lines?.forEach((l) => s?.onLine?.(l));
    } else if (msg.t === 'host-ready') {
      resetPage();
      bridge.state = 'loading';
      const kind = bridge.kind;
      const gen = bridge.gen;
      load(kind, gen).catch((err: Error) => {
        if (bridge.gen !== gen) return;
        if (kind === 'full') return fallBackToLite(err.message);
        bridge.state = 'failed';
        bridge.failure = err.message;
        changed();
        fail(err.message);
      });
    } else if (msg.t === 'loaded') {
      bridge.state = 'loaded';
      bridge.answered = false;
      changed();
      const queued = bridge.queue;
      bridge.queue = [];
      queued.forEach(inject);
    } else if (msg.t === 'fail') {
      const reason = msg.reason ?? 'engine failed';
      // The full network loaded but its worker died before ever answering: most likely memory.
      if (bridge.kind === 'full' && bridge.state === 'loaded' && !bridge.answered) {
        // This review's commands are gone with the worker: fail it; the next one runs on lite.
        fail(reason);
        bridge.queue = [];
        return fallBackToLite(reason);
      }
      if (bridge.state !== 'loaded') {
        if (bridge.kind === 'full') return fallBackToLite(reason);
        bridge.state = 'failed';
        bridge.failure = reason;
        changed();
      }
      fail(reason);
    }
  }, []);

  // The OS can kill the WebView's process to save memory. While the full network is still loading
  // that means it doesn't fit: use lite. Otherwise fail the running review and reload the page.
  const onGone = React.useCallback(() => {
    if (bridge.state === 'loading' && bridge.kind === 'full') return fallBackToLite('page ended while loading');
    bridge.state = 'waiting';
    bridge.queue = [];
    resetPage();
    fail('engine process ended');
    ref.current?.reload();
  }, []);

  React.useEffect(() => {
    bridge.view = ref.current;
    return () => {
      bridge.view = null;
    };
  }, []);

  return (
    <View pointerEvents="none" style={styles.host}>
      <WebView
        ref={ref}
        source={{ html: ENGINE_HOST_HTML, baseUrl: 'https://engine.kibitz.local/' }}
        originWhitelist={['*']}
        onMessage={onMessage}
        onContentProcessDidTerminate={onGone}
        onRenderProcessGone={onGone}
        style={styles.view}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', width: 1, height: 1, opacity: 0, overflow: 'hidden' },
  view: { width: 1, height: 1, backgroundColor: 'transparent' },
});
