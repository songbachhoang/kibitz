import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { CONTACT_EMAIL, SITE_URL } from "./site";

// App Store review and privacy law both need a real way to reach us from the privacy policy.
test("the privacy and support pages have a contact email", () => {
  expect(CONTACT_EMAIL).toMatch(/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/);
});

// The app sends people to the site and claims its links, so all three have to name the same place.
test("the app links to the site, and opens links to its host", () => {
  expect(readFileSync("mobile/lib/brand.ts", "utf8")).toContain(`WEB_URL = '${SITE_URL}'`);
  expect(JSON.parse(readFileSync("mobile/app.json", "utf8")).expo.ios.associatedDomains).toEqual([`applinks:${new URL(SITE_URL).host}`]);
});
