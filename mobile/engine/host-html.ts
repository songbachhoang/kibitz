import stockfishJs from './stockfish-js.generated';

/**
 * The page inside the hidden engine WebView. It turns the loader script and the .wasm bytes it is
 * handed into blob URLs and starts Stockfish as a Web Worker. The worker reads its .wasm address from
 * the part of its own URL after "#", so no file access is needed on either platform.
 *
 * Messages to the app are JSON: {t:'host-ready'} | {t:'started'} | {t:'lines', lines} | {t:'fail', reason}.
 */
const PAGE_SCRIPT = `
(function () {
  var RN = window.ReactNativeWebView;
  function post(o) { RN.postMessage(JSON.stringify(o)); }
  var jsUrl = URL.createObjectURL(new Blob([STOCKFISH_JS], { type: 'text/javascript' }));
  var wasmUrl = null, worker = null, pending = [], buf = [], timer = null;

  function flush() { timer = null; if (buf.length) { post({ t: 'lines', lines: buf }); buf = []; } }
  // Engine output comes in bursts of "info" lines; send them in batches, and the lines a caller is
  // waiting on (uciok, readyok, bestmove) at once.
  function onLine(line) {
    buf.push(line);
    if (/^(bestmove|uciok|readyok)/.test(line)) { if (timer) clearTimeout(timer); flush(); }
    else if (!timer) timer = setTimeout(flush, 30);
  }
  function decode(b64) {
    if (Uint8Array.fromBase64) return Uint8Array.fromBase64(b64);
    var s = atob(b64), out = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }

  window.__kibitzLoad = function (b64) {
    try {
      wasmUrl = URL.createObjectURL(new Blob([decode(b64)], { type: 'application/wasm' }));
      post({ t: 'loaded' });
    } catch (e) { post({ t: 'fail', reason: 'decode: ' + e }); }
  };
  window.__kibitzStart = function () {
    if (worker) worker.terminate();
    pending = []; buf = [];
    try {
      worker = new Worker(jsUrl + '#' + encodeURIComponent(wasmUrl));
      worker.onmessage = function (e) { if (typeof e.data === 'string') onLine(e.data); };
      worker.onerror = function (e) { e.preventDefault(); post({ t: 'fail', reason: 'worker: ' + (e.message || 'error') }); };
      post({ t: 'started' });
    } catch (e) { post({ t: 'fail', reason: 'start: ' + e }); }
  };
  window.__kibitzSend = function (cmd) { if (worker) worker.postMessage(cmd); };
  window.__kibitzStop = function () { if (worker) { worker.terminate(); worker = null; } };
  post({ t: 'host-ready' });
})();
`;

// "</script" inside the inlined loader would end the script tag early.
const inline = (s: string) => JSON.stringify(s).replace(/<\/(script)/gi, '<\\/$1');

export const ENGINE_HOST_HTML = `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body><script>var STOCKFISH_JS = ${inline(
  stockfishJs
)};${PAGE_SCRIPT}</script></body></html>`;
