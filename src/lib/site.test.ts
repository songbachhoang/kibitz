import { expect, test } from "vitest";
import { CONTACT_EMAIL } from "./site";

// App Store review and privacy law both need a real way to reach us from the privacy policy.
test("the privacy and support pages have a contact email", () => {
  expect(CONTACT_EMAIL).toMatch(/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/);
});
