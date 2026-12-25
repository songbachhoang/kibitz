"use client";

import { BASE_PATH } from "./site";
import { Engine, type EngineTransport } from "./uci";

// Stockfish 19 lite, single-threaded: runs on the player's device, so a review costs us nothing.
// The files are copied from node_modules/stockfish/bin into public/engine by scripts/copy-engine.mjs.
const ENGINE_URL = `${BASE_PATH}/engine/stockfish-19-lite-single.js`;

function workerTransport(url: string): EngineTransport {
  const worker = new Worker(url);
  return {
    send: (cmd) => worker.postMessage(cmd),
    onLine: (cb) => {
      worker.onmessage = (e: MessageEvent<string>) => cb(String(e.data));
    },
    onFail: (cb) => {
      worker.onerror = (e) => {
        e.preventDefault();
        cb("worker-error");
      };
      worker.onmessageerror = () => cb("message-error");
    },
    close: () => worker.terminate(),
  };
}

/** The browser engine: Stockfish in a Web Worker. */
export function createWebEngine(multiPv = 2) {
  return new Engine(workerTransport(ENGINE_URL), multiPv);
}

export type { Engine } from "./uci";
