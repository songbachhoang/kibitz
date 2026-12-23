// Public facts about Matewise shown on the web pages and linked from the app's About screen.

/** The seller of record in the App Store. */
export const PUBLISHER = "Cognito Technology Canada";

/** Where people reach us about support and privacy (Bach, 2026-12-08). If it is ever emptied, the
 * pages show a placeholder and src/lib/site.test.ts fails, so it can't ship blank. */
export const CONTACT_EMAIL = "info@livesoft.ca";

export const SOURCE_URL = "https://github.com/songbachhoang/kibitz";
export const ISSUES_URL = `${SOURCE_URL}/issues`;

/** Last change to the privacy policy's substance. */
export const PRIVACY_UPDATED = "December 8, 2026";

/** The web demo's public address, used for absolute links in share cards, robots.txt and the
 * sitemap. Same as WEB_URL in mobile/lib/brand.ts; change both if matewise.app is registered. */
export const SITE_URL = "https://matewise-app.vercel.app";
