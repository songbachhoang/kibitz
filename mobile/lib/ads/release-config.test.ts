import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Google's sample AdMob publisher. Its app IDs only work with Google's test ad units.
const TEST_PUBLISHER = 'ca-app-pub-3940256099942544';
const mobile = join(__dirname, '..', '..');

describe('AdMob release config', () => {
  it('app IDs (app.json) and interstitial unit IDs (config.ts) are both test or both real', () => {
    const app = JSON.parse(readFileSync(join(mobile, 'app.json'), 'utf8'));
    const plugin = app.expo.plugins.find((p: unknown) => Array.isArray(p) && p[0] === 'react-native-google-mobile-ads');
    expect(plugin, 'react-native-google-mobile-ads plugin in app.json').toBeTruthy();
    const appIds: string[] = [plugin[1].androidAppId, plugin[1].iosAppId];

    // config.ts is read as text so this test needs no React Native.
    const config = readFileSync(join(__dirname, 'config.ts'), 'utf8');
    const from = config.indexOf('INTERSTITIAL_UNIT_IDS');
    const block = config.slice(from, config.indexOf('};', from));
    const unitIds = [...block.matchAll(/(ios|android):\s*'([^']+)'/g)].map((m) => m[2]);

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

  it('never asks for tracking: no ATT prompt text, and the privacy manifest says no tracking', () => {
    const app = JSON.parse(readFileSync(join(mobile, 'app.json'), 'utf8'));
    const plugin = app.expo.plugins.find((p: unknown) => Array.isArray(p) && p[0] === 'react-native-google-mobile-ads');
    expect(plugin[1].userTrackingUsageDescription).toBeUndefined();
    expect(app.expo.ios.infoPlist?.NSUserTrackingUsageDescription).toBeUndefined();
    expect(app.expo.ios.privacyManifests.NSPrivacyTracking).toBe(false);
  });
});
