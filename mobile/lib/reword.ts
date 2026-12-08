import { acceptRewording, REWORD_INSTRUCTIONS } from '@lib/reword';
import * as React from 'react';
import { rewordAvailability, rewordNative } from '../modules/kibitz-reword';
import { useSettings } from './store';

export { rewordAvailability };

// One rewrite per note per app run; a note that fails the check stays as written. Notes go to the
// model one at a time, so a lesson's dozen notes don't compete for the phone's model at once.
const done = new Map<string, string>();
const pending = new Map<string, Promise<string>>();
let queue: Promise<unknown> = Promise.resolve();

function reword(text: string): Promise<string> {
  const hit = done.get(text);
  if (hit !== undefined) return Promise.resolve(hit);
  let p = pending.get(text);
  if (!p) {
    p = queue
      .then(() => rewordNative(text, REWORD_INSTRUCTIONS))
      .then((out) => {
        const kept = acceptRewording(text, out);
        if (__DEV__) console.log(`[reword] ${kept === text ? 'rejected' : 'accepted'}: ${out}`);
        return kept;
      })
      .catch((e) => {
        if (__DEV__) console.log(`[reword] failed: ${e?.message ?? e}`);
        return text;
      })
      .then((out) => {
        done.set(text, out);
        pending.delete(text);
        return out;
      });
    queue = p;
    pending.set(text, p);
  }
  return p;
}

/** The note as checked, or its on-device rewording once ready, when you turned rewording on. */
export function useReworded(text: string): string {
  const { reword: on } = useSettings();
  const [out, setOut] = React.useState(() => (on ? done.get(text) : undefined) ?? text);
  React.useEffect(() => {
    if (!on || rewordAvailability() !== 'available') {
      setOut(text);
      return;
    }
    let live = true;
    setOut(done.get(text) ?? text);
    reword(text).then((r) => live && setOut(r));
    return () => {
      live = false;
    };
  }, [text, on]);
  return out;
}
