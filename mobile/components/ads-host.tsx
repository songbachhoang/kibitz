import { startAds } from '@/lib/ads';
import * as React from 'react';

/**
 * Starts ads at launch, with no screen of its own: records the first day of use (no ads that day),
 * and from the next day asks for consent where the law needs it and starts Google's SDK.
 */
export function AdsHost() {
  React.useEffect(() => {
    startAds().catch(() => undefined);
  }, []);
  return null;
}
