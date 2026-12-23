import { createNativeEngine } from '@/engine/native-engine';
import type { Engine, EngineLine } from '@lib/uci';
import { useFocusEffect } from 'expo-router';
import * as React from 'react';

// Stockfish on the position in front of you, going deeper while you look at it. It rests after a while
// (the phone gets warm otherwise), when you leave the screen, and when it's turned off.

const LINES = 3;
const DEPTH = 30;
const MAX_MS = 15_000;
/** The lines change many times a second at first: too fast to read, and every change costs a redraw. */
const REDRAW_MS = 220;

export type Live = { lines: EngineLine[]; failed: boolean };
const NOTHING: EngineLine[] = [];

/** What the engine sees in `fen`, or nothing while `fen` is undefined. */
export function useLive(fen: string | undefined): Live {
  const engine = React.useRef<Engine | null>(null);
  const watching = React.useRef<(() => void) | null>(null);
  const [focused, setFocused] = React.useState(false);
  const [seen, setSeen] = React.useState<{ fen?: string; lines: EngineLine[]; failed?: boolean }>({ lines: NOTHING });

  // One engine for the whole app: hold it only while this screen is in front.
  useFocusEffect(
    React.useCallback(() => {
      setFocused(true);
      return () => {
        setFocused(false);
        // Before the engine goes: a search that fails starts another, which would end the next screen's.
        watching.current?.();
        engine.current?.terminate();
        engine.current = null;
      };
    }, [])
  );

  React.useEffect(() => {
    if (!fen || !focused) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let latest: EngineLine[] = NOTHING;
    let stop: () => void = () => undefined;
    let live = true;
    const show = () => {
      timer = undefined;
      setSeen({ fen, lines: latest });
    };
    const start = (again: boolean) => {
      engine.current ??= createNativeEngine(LINES);
      stop = watching.current = engine.current.watch(fen, DEPTH, MAX_MS, {
        multiPv: LINES,
        onLines: (lines) => {
          latest = lines;
          timer ??= setTimeout(show, REDRAW_MS);
        },
        onFail: () => {
          engine.current = null;
          if (!live) return;
          if (again) start(false);
          else setSeen({ fen, lines: NOTHING, failed: true });
        },
      });
    };
    start(true);
    return () => {
      live = false;
      stop();
      if (timer) clearTimeout(timer);
    };
  }, [fen, focused]);

  return seen.fen === fen ? { lines: seen.lines, failed: !!seen.failed } : { lines: NOTHING, failed: false };
}
