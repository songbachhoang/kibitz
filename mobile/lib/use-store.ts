import { NavigationContext } from 'expo-router/react-navigation';
import * as React from 'react';

/** How long a screen behind another one waits before it catches up: past the answer sliding in. */
const LATER_MS = 900;

/**
 * Follows a value kept outside React. The screen in front hears of a change at once. Screens behind it
 * (the tabs, while you solve a puzzle on top of them) redraw a moment later, or when you come back to
 * them if that's sooner: all of them redrawing at once held up the answer on the screen you're looking at.
 */
export function useStore<T>(subscribe: (l: () => void) => () => void, read: () => T): T {
  const nav = React.useContext(NavigationContext);
  const follow = React.useCallback(
    (changed: () => void) => {
      let later: ReturnType<typeof setTimeout> | undefined;
      const now = () => {
        clearTimeout(later);
        later = undefined;
        changed();
      };
      const off = subscribe(() => {
        if (!nav || nav.isFocused()) now();
        else later ??= setTimeout(now, LATER_MS);
      });
      const offFocus = nav?.addListener('focus', now);
      return () => {
        clearTimeout(later);
        off();
        offFocus?.();
      };
    },
    [subscribe, nav]
  );
  return React.useSyncExternalStore(follow, read);
}
