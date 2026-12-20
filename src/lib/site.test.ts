import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { CONTACT_EMAIL, SITE_URL } from "./site";

// App Store review and privacy law both need a real way to reach us from the privacy policy.
test("the privacy and support pages have a contact email", () => {
  expect(CONTACT_EMAIL).toMatch(/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/);
});

// The app links the privacy and support pages at WEB_URL; share cards and the sitemap use SITE_URL.
// Read as text: mobile/ files compile against Expo's tsconfig, which the root install doesn't have.
test("the web demo and the app agree on the site's address", () => {
  const brand = readFileSync(join(__dirname, "../../mobile/lib/brand.ts"), "utf8");
  expect(brand).toContain(`WEB_URL = '${SITE_URL}'`);
  expect(SITE_URL).not.toMatch(/\/$/);
});
