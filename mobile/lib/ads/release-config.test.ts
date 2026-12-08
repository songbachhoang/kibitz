import { describe, expect, it } from 'vitest';
import appConfig from '../../app.json';
import { INTERSTITIAL_UNIT_IDS } from './config';

// Google's sample AdMob publisher. Its app IDs only work with Google's test ad units.
const TEST_PUBLISHER = 'ca-app-pub-3940256099942544';
const plugin = appConfig.expo.plugins.find((p) => Array.isArray(p) && p[0] === 'react-native-google-mobile-ads') as
  | [string, { androidAppId: string; iosAppId: string; userTrackingUsageDescription?: string }]
  | undefined;

describe('AdMob release config', () => {
  it('app IDs (app.json) and interstitial unit IDs (config.ts) are both test or both real', () => {
    expect(plugin, 'react-native-google-mobile-ads plugin in app.json').toBeTruthy();
    const appIds = [plugin![1].androidAppId, plugin![1].iosAppId];
    const unitIds = [INTERSTITIAL_UNIT_IDS.ios, INTERSTITIAL_UNIT_IDS.android].filter((u): u is string => !!u);

    const appIdsAreTest = appIds.map((id) => id.startsWith(TEST_PUBLISHER));
    if (unitIds.length > 0) {
      // Real units were filled in, so the app IDs must be real too, and from the same publisher.
      expect(appIdsAreTest).toEqual([false, false]);
      for (const unit of unitIds) {
        expect(unit.startsWith(TEST_PUBLISHER), `${unit} is a test unit`).toBe(false);
        expect(appIds.some((id) => id.split('~')[0] === unit.split('/')[0])).toBe(true);
      }
    } else {
      expect(appIdsAreTest).toEqual([true, true]);
    }
  });

  it('Android blocks the advertising ID exactly while there are no real unit IDs', () => {
    // No real IDs: release builds show no ads, so the store forms say "no advertising ID". With real
    // IDs the block must come out (and the Play Advertising ID form says "yes, advertising").
    const real = !!(INTERSTITIAL_UNIT_IDS.ios || INTERSTITIAL_UNIT_IDS.android);
    const blocked: string[] = appConfig.expo.android.blockedPermissions;
    for (const perm of [
      'com.google.android.gms.permission.AD_ID',
      'android.permission.ACCESS_ADSERVICES_AD_ID',
      'android.permission.ACCESS_ADSERVICES_ATTRIBUTION',
      'android.permission.ACCESS_ADSERVICES_TOPICS',
    ])
      expect(blocked.includes(perm), perm).toBe(!real);
  });

  it('never asks for tracking: no ATT prompt text, and the privacy manifest says no tracking', () => {
    expect(plugin![1].userTrackingUsageDescription).toBeUndefined();
    expect((appConfig.expo.ios as { infoPlist?: Record<string, unknown> }).infoPlist?.NSUserTrackingUsageDescription).toBeUndefined();
    expect(appConfig.expo.ios.privacyManifests.NSPrivacyTracking).toBe(false);
  });
});
