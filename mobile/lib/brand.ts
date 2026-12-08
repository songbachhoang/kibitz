import appConfig from '../app.json';

// Every user-facing mention of the app's name in the app's screens goes through this file.
//
// The name under the home-screen icon is `expo.name` in app.json, which still says "Kibitz": it
// changes, with the slug, scheme, bundle id and package, in one rename PR after the parallel
// feature branches merge (the list is in docs/store-readiness.md, "Renaming"). After that PR the
// two must stay the same.
//
// Not brand strings, and they must NOT change on a rename: the `kibitz:` storage keys in
// lib/store.ts (renaming them loses every player's saved progress) and the engine bridge's
// internal `__kibitz*` function names.

/** The app's display name, e.g. in titles and the About screen. Chosen by Bach 2026-12-08. */
export const APP_NAME = 'Matewise';

/** The marketing version shown to players (the store build number is managed by EAS). */
export const APP_VERSION = appConfig.expo.version;

/** One-line pitch, reused by the About screen and the store listing draft. */
export const TAGLINE = 'Free, unlimited chess game review that turns into lessons.';

/** Source of the bundled chess engine (GPL-3 asks us to point to it). */
export const ENGINE_SOURCE_URL = 'https://github.com/nmrugg/stockfish.js';
