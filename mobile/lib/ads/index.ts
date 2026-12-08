import * as React from 'react';
import { ADS_ENABLED } from './config';
import { canShowAd, pastFirstDay, withFirstOpen } from './rules';
import { sdk } from './sdk';
import { getAdState, setAdState } from './state';

// One ad a day, after a finished lesson (docs/ads-plan.md). Screens use only these functions:
// startAds at launch, prepareAd when a lesson opens, showAdIfDue on the lesson's Done.

/** Ads can run in this build: switched on, on a phone, and with a unit to load (release builds need real IDs). */
export const adsActive = ADS_ENABLED && sdk.available && sdk.unitId() !== null;

/**
 * At launch: remember the first day of use. From the next day on, ask for consent (Google's form
 * shows only where the law needs it) and start the SDK. Nothing about ads runs on the first day.
 */
export async function startAds(now = Date.now()) {
  if (!adsActive) return;
  const saved = getAdState();
  const state = withFirstOpen(saved, now);
  if (state !== saved) setAdState(state);
  if (pastFirstDay(state, now)) {
    await sdk.setup();
    consentChanged();
  }
}

/** When a lesson opens: if an ad may show today, load one in the background so it is ready at Done. */
export async function prepareAd(now = Date.now()) {
  const unit = sdk.unitId();
  if (!adsActive || !unit || !canShowAd(getAdState(), now)) return;
  // Never the consent form here: that belongs to launch (startAds), not to a lesson.
  if (await sdk.readyQuietly()) sdk.load(unit);
}

/**
 * On a finished lesson's Done: show the loaded ad if one may show today, and resolve once it closes
 * (at once if there is none). The day counts as used only when the ad actually appeared.
 */
export async function showAdIfDue(now = Date.now()): Promise<boolean> {
  if (!adsActive || !canShowAd(getAdState(), now) || !sdk.isLoaded()) return false;
  return sdk.show(() => setAdState({ ...getAdState(), lastShownAt: Date.now() }));
}

// Settings re-reads "is the privacy button needed?" whenever the consent answer may have changed.
let consentVersion = 0;
const consentListeners = new Set<() => void>();
function consentChanged() {
  consentVersion++;
  consentListeners.forEach((l) => l());
}
function subscribeConsent(l: () => void) {
  consentListeners.add(l);
  return () => consentListeners.delete(l);
}

/** Settings: whether to offer "Ad privacy choices" (only where Google's consent rules apply). */
export function useAdPrivacyOptions() {
  const version = React.useSyncExternalStore(subscribeConsent, () => consentVersion);
  const [required, setRequired] = React.useState(false);
  React.useEffect(() => {
    if (!adsActive) return;
    let live = true;
    sdk.privacyOptionsRequired().then((r) => live && setRequired(r), () => undefined);
    return () => {
      live = false;
    };
  }, [version]);
  const open = React.useCallback(async () => {
    await sdk.showPrivacyOptions();
    consentChanged();
  }, []);
  return { required, open };
}
