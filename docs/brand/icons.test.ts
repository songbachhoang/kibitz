import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import appConfig from '../../mobile/app.json';

const mobile = join(__dirname, '../../mobile');

// Reads width, height and colour type from a PNG's IHDR chunk.
function pngInfo(path: string) {
  const b = readFileSync(join(mobile, path));
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20), hasAlpha: b[25] === 4 || b[25] === 6 };
}

// App Store Connect rejects an icon with an alpha channel; regenerate with make-icons.mjs.
test('iOS icon is 1024×1024 with no alpha', () => {
  expect(pngInfo(appConfig.expo.icon)).toEqual({ width: 1024, height: 1024, hasAlpha: false });
});

test('every image app.json points at exists', () => {
  const splash = appConfig.expo.plugins.find((p) => Array.isArray(p) && p[0] === 'expo-splash-screen');
  const options = splash?.[1] as { image: string; dark: { image: string } } | undefined;
  const paths = [
    appConfig.expo.icon,
    appConfig.expo.android.adaptiveIcon.foregroundImage,
    appConfig.expo.android.adaptiveIcon.monochromeImage,
    appConfig.expo.web.favicon,
    options?.image,
    options?.dark.image,
  ];
  for (const p of paths) {
    expect(p, 'missing image path in app.json').toBeTruthy();
    expect(existsSync(join(mobile, p as string)), p).toBe(true);
  }
});
