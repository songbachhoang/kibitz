import { Platform } from 'react-native';
import mobileAds, {
  AdEventType,
  AdsConsent,
  AdsConsentDebugGeography,
  AdsConsentPrivacyOptionsRequirementStatus,
  InterstitialAd,
  MaxAdContentRating,
  TestIds,
} from 'react-native-google-mobile-ads';
import { INTERSTITIAL_UNIT_IDS } from './config';
import type { AdSdk } from './types';

// Google Mobile Ads on the phone: consent, start, and one interstitial at a time. Follows Gambit
// Room's src/monetization/ads.native.ts. Ads are always non-personalized and rated G, so nothing
// tracks the player and iOS needs no tracking prompt.

/** Google drops a loaded interstitial after an hour; reload a little before that. */
const LOADED_FOR_MS = 50 * 60_000;
/** Backstop if the SDK never reports the ad closing; long enough for any video interstitial. */
const WATCHDOG_MS = 3 * 60_000;

/** The privacy form can't open while a sheet is closing: retry for up to ~3 s. */
const PRESENT_TRIES = 10;
const PRESENT_RETRY_MS = 300;

let ready: Promise<boolean | null> | null = null;

/** Dev builds only: EXPO_PUBLIC_ADS_DEBUG_EEA=1 makes Google treat the simulator as in the EU, to test the consent form. */
const consentOptions =
  __DEV__ && process.env.EXPO_PUBLIC_ADS_DEBUG_EEA === '1' ? { debugGeography: AdsConsentDebugGeography.EEA } : {};

async function setup(): Promise<boolean | null> {
  // Shows Google's consent form only where required (EU/UK/Switzerland). If that check fails
  // (offline, form error), fall back to the answer saved last time; never assume consent.
  let checked = true;
  const consent = await AdsConsent.gatherConsent(consentOptions).catch(() => {
    checked = false;
    return AdsConsent.getConsentInfo().catch(() => null);
  });
  // No saved "yes" and the check failed: unknown, not a refusal.
  if (!consent?.canRequestAds) return checked ? false : null;
  await mobileAds().setRequestConfiguration({ maxAdContentRating: MaxAdContentRating.G });
  await mobileAds().initialize();
  return true;
}

/** Run setup once; a "no" or an error is not kept, so a later call (after a new answer, or back online) checks again. */
function ensureReady(): Promise<boolean | null> {
  ready ??= setup().then(
    (ok) => {
      if (!ok) ready = null;
      return ok;
    },
    () => ((ready = null), null),
  );
  return ready;
}

/**
 * Ready without showing any form: true only if this session's setup already said yes, or the answer
 * saved on the phone allows ads. Used inside the app's screens, where a consent form must never pop up.
 */
async function readyQuietly(): Promise<boolean> {
  if (ready && (await ready) === true) return true;
  const info = await AdsConsent.getConsentInfo().catch(() => null);
  if (!info?.canRequestAds) return false;
  await mobileAds().setRequestConfiguration({ maxAdContentRating: MaxAdContentRating.G });
  await mobileAds().initialize();
  ready ??= Promise.resolve(true);
  return true;
}

/** A load that hasn't answered in this long is given up, so the next lesson can start a new one. */
const LOAD_STUCK_MS = 60_000;

let ad: InterstitialAd | null = null;
let loadStartedAt = 0;
let loadedAt = 0;
let showing = false;

function drop() {
  ad?.removeAllListeners();
  ad = null;
  loadedAt = 0;
}

export const sdk: AdSdk = {
  available: true,

  unitId() {
    if (__DEV__) return TestIds.INTERSTITIAL;
    return INTERSTITIAL_UNIT_IDS[Platform.OS === 'ios' ? 'ios' : 'android'];
  },

  setup: ensureReady,

  readyQuietly,

  load(unitId) {
    if (showing) return;
    const now = Date.now();
    const loading = !!ad && !ad.loaded && now - loadStartedAt < LOAD_STUCK_MS;
    const fresh = !!ad?.loaded && now - loadedAt < LOADED_FOR_MS;
    if (loading || fresh) return;
    drop();
    const next = InterstitialAd.createForAdRequest(unitId, { requestNonPersonalizedAdsOnly: true });
    ad = next;
    loadStartedAt = now;
    next.addAdEventListener(AdEventType.LOADED, () => {
      if (ad === next) loadedAt = Date.now();
    });
    // A failed load is dropped; the next finished lesson tries again. No retry loop.
    next.addAdEventListener(AdEventType.ERROR, () => {
      if (ad === next && !showing) drop();
    });
    next.load();
  },

  isLoaded() {
    return !!ad?.loaded && Date.now() - loadedAt < LOADED_FOR_MS;
  },

  show(onShown) {
    const current = ad;
    if (!current || !sdk.isLoaded() || showing) return Promise.resolve(false);
    showing = true;
    return new Promise<boolean>((resolve) => {
      let opened = false;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(watchdog);
        showing = false;
        if (ad === current) drop(); // an interstitial shows once
        resolve(opened);
      };
      const watchdog = setTimeout(finish, WATCHDOG_MS);
      current.addAdEventListener(AdEventType.OPENED, () => {
        if (opened) return;
        opened = true;
        onShown();
      });
      current.addAdEventListener(AdEventType.CLOSED, finish);
      current.addAdEventListener(AdEventType.ERROR, finish);
      current.show().catch(finish);
    });
  },

  async privacyOptionsRequired() {
    const info = await AdsConsent.getConsentInfo().catch(() => null);
    return info?.privacyOptionsRequirementStatus === AdsConsentPrivacyOptionsRequirementStatus.REQUIRED;
  },

  async showPrivacyOptions() {
    // Google presents the form from the window's root screen, which can't present while another
    // sheet is up (Settings is one). The caller closes that sheet first; retry until it has gone.
    for (let i = 0; i < PRESENT_TRIES; i++) {
      if (await AdsConsent.showPrivacyOptionsForm().then(() => true, () => false)) break;
      await new Promise((r) => setTimeout(r, PRESENT_RETRY_MS));
    }
    // A "yes" that became a "no" must stop future requests: forget the cached result.
    ready = null;
    drop();
    return ensureReady();
  },
};
