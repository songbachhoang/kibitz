import appConfig from '../app.json';

// Every user-facing mention of the app's name in the app's screens goes through this file.
//
// The name under the home-screen icon is `expo.name` in app.json; the two must stay the same
// (lib/brand.test.ts checks it).
//
// Not brand strings, and they must NOT change on a rename: the `kibitz:` storage keys in
// lib/store.ts and lib/my-games.ts, the `kibitz.db` database, the notification and background-task
// ids in lib/notifications.ts (renaming any of them loses every player's saved progress or orphans
// what the phone already scheduled), and the engine bridge's internal `__kibitz*` function names.

/** The app's display name, e.g. in titles and the About screen. Chosen by Bach 2026-12-08. */
export const APP_NAME = 'Matewise';

/** The marketing version shown to players (the store build number is managed by EAS). */
export const APP_VERSION = appConfig.expo.version;

/** One-line pitch, reused by the About screen and the store listing draft. */
export const TAGLINE = 'Free, unlimited chess game review that turns into lessons.';

/** Matewise's own source: the app is GPL-3, so the About screen and the store listing link here. */
export const APP_SOURCE_URL = 'https://github.com/songbachhoang/kibitz';

/** Hosted on the web demo (src/app/privacy, src/app/support); the store listing uses the same URLs. */
export const WEB_URL = 'https://www.livesoft.ca/matewise';
export const PRIVACY_URL = `${WEB_URL}/privacy`;
export const SUPPORT_URL = `${WEB_URL}/support`;

/** Source of the chess engine (GPL-3 asks us to point to it): WebAssembly Stockfish on the web. */
export const ENGINE_SOURCE_URL = 'https://github.com/nmrugg/stockfish.js';
/** In the iOS and Android apps, Stockfish 19 itself is compiled in (modules/stockfish-native). */
export const NATIVE_ENGINE_SOURCE_URL = 'https://github.com/official-stockfish/Stockfish/tree/sf_19';
