// The one-ad-a-day switch and IDs. Plan: docs/ads-plan.md.

/**
 * Master switch. Off: the ads SDK never starts, no consent form is shown, nothing is requested,
 * and Settings shows nothing about ads.
 */
export const ADS_ENABLED = true;

/**
 * Real AdMob interstitial unit IDs, from Bach's AdMob account. Until they are filled in, debug builds
 * show Google's test ads and release builds show no ads at all, so a test ID can never ship. The
 * AdMob *app* IDs live in app.json (react-native-google-mobile-ads plugin); `npm test` checks the two
 * agree (release-config.test.ts).
 */
export const INTERSTITIAL_UNIT_IDS: { ios: string | null; android: string | null } = {
  ios: null,
  android: null,
};
