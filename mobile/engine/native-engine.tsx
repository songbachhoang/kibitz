import { Engine, type EngineTransport } from '@lib/uci';
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import * as React from 'react';
import { StyleSheet, View } from 'react-native';
import WebView, { type WebViewMessageEvent } from 'react-native-webview';
import { ENGINE_HOST_HTML } from './host-html';

// One hidden WebView hosts Stockfish for the whole app. Each review gets a fresh engine (a new worker
// inside that page); the 1.8 MB .wasm is read and handed over once, when the app starts.

type Session = {
  onLine?: (line: string) => void;
  onFail?: (reason: string) => void;
};

type HostState = 'waiting' | 'loading' | 'loaded' | 'failed';

const bridge = {
  view: null as WebView | null,
  state: 'waiting' as HostState,
  failure: null as string | null,
  queue: [] as string[],
  session: null as Session | null,
  wasm: null as string | null, // base64, kept so a crashed page can be reloaded quickly
};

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

function nativeTransport(): EngineTransport {
  bridge.session?.onFail?.('replaced');
  const session: Session = {};
  bridge.session = session;
  // A failed load (e.g. memory pressure while decoding) gets one fresh try per new engine.
  if (bridge.state === 'failed') {
    bridge.state = 'waiting';
    bridge.queue = [];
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
  return new Engine(nativeTransport(), multiPv);
}

async function wasmBase64() {
  if (bridge.wasm) return bridge.wasm;
  const [asset] = await Asset.loadAsync(require('@/assets/engine/stockfish.wasm'));
  if (!asset.localUri) throw new Error('engine file missing');
  bridge.wasm = await new File(asset.localUri).base64();
  return bridge.wasm;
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
    if (msg.t === 'host-ready') {
      bridge.state = 'loading';
      wasmBase64().then(
        (b64) => inject(`__kibitzLoad(${JSON.stringify(b64)})`),
        (err: Error) => {
          bridge.state = 'failed';
          bridge.failure = err.message;
          fail(err.message);
        }
      );
    } else if (msg.t === 'loaded') {
      bridge.state = 'loaded';
      bridge.failure = null;
      const queued = bridge.queue;
      bridge.queue = [];
      queued.forEach(inject);
    } else if (msg.t === 'lines') {
      const s = bridge.session;
      msg.lines?.forEach((l) => s?.onLine?.(l));
    } else if (msg.t === 'fail') {
      if (bridge.state !== 'loaded') {
        bridge.state = 'failed';
        bridge.failure = msg.reason ?? 'engine failed';
      }
      fail(msg.reason ?? 'engine failed');
    }
  }, []);

  // The OS can kill a background WebView's process to save memory: fail the running review and
  // reload the page, which reloads the engine.
  const onGone = React.useCallback(() => {
    bridge.state = 'waiting';
    bridge.queue = [];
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
