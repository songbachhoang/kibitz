import { startAds } from '@/lib/ads';
import * as React from 'react';
import { AppState } from 'react-native';

/**
 * Starts ads with no screen of its own: records the first day of use (no ads that day), and from
 * the next day asks for consent where the law needs it and starts Google's SDK. Runs at launch and
 * whenever the app comes back to the front, so a new day's consent form appears then, never inside
 * a lesson.
 */
export function AdsHost() {
  React.useEffect(() => {
    startAds().catch(() => undefined);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') startAds().catch(() => undefined);
    });
    return () => sub.remove();
  }, []);
  return null;
}
