import { expect, test } from 'vitest';
import appConfig from '../app.json';
import { APP_NAME } from './brand';

// The home-screen name (app.json) and the name on every screen (APP_NAME) must not drift apart.
test('app.json name matches APP_NAME', () => {
  expect(appConfig.expo.name).toBe(APP_NAME);
});

// Once the app is in a store these can never change; this catches an accidental edit.
test('store identifiers are the Matewise ones', () => {
  expect(appConfig.expo.slug).toBe('matewise');
  expect(appConfig.expo.scheme).toBe('matewise');
  expect(appConfig.expo.ios.bundleIdentifier).toBe('app.matewise.ios');
  expect(appConfig.expo.android.package).toBe('app.matewise.android');
});
