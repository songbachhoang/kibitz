import appConfig from '../app.json';

// Every user-facing mention of the app's name goes through this file. The name itself comes from
// `expo.name` in app.json (the name under the icon), so renaming the app is one edit there; the
// other store identifiers that change with it are listed in docs/store-readiness.md ("Renaming").
//
// Not brand strings, and they must NOT change on a rename: the `kibitz:` storage keys in
// lib/store.ts (renaming them loses every player's saved progress) and the engine bridge's
// internal `__kibitz*` function names.

/** The app's display name, e.g. in titles and the About screen. */
export const APP_NAME = appConfig.expo.name;

/** The marketing version shown to players (the store build number is managed by EAS). */
export const APP_VERSION = appConfig.expo.version;

/** One-line pitch, reused by the About screen and the store listing draft. */
export const TAGLINE = 'Free, unlimited chess game review that turns into lessons.';

/** Source of the bundled chess engine (GPL-3 asks us to point to it). */
export const ENGINE_SOURCE_URL = 'https://github.com/nmrugg/stockfish.js';
