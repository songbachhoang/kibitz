// Public facts about Matewise shown on the web pages and linked from the app's About screen.

/** The seller of record in the App Store. */
export const PUBLISHER = "Cognito Technology Canada";

/** Where people reach us about support and privacy (Bach, 2026-12-08). If it is ever emptied, the
 * pages show a placeholder and src/lib/site.test.ts fails, so it can't ship blank. */
export const CONTACT_EMAIL = "info@livesoft.ca";

export const SOURCE_URL = "https://github.com/songbachhoang/kibitz";
export const ISSUES_URL = `${SOURCE_URL}/issues`;

/** The site lives in a folder of LiveSoft's site, which passes /matewise/* on to this Vercel project
 * (vercel.json in the livesoftca repo). Next adds the folder to links and pages; plain URLs need it by hand. */
export const BASE_PATH = "/matewise";

/** Where people reach the site. The app's links use the same address (mobile/lib/brand.ts). */
export const SITE_URL = `https://www.livesoft.ca${BASE_PATH}`;

/** Last change to the privacy policy's substance. */
export const PRIVACY_UPDATED = "December 24, 2026";
