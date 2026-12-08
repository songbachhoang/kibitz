# Privacy and support text for the ads release (draft, not live)

> **Not live.** The pages at matewise-app.vercel.app still say "no ads", which is true until a build
> with real AdMob IDs ships (release builds show no ads before that). Apply these changes to
> `src/app/privacy/page.tsx` and `src/app/support/page.tsx` **only after Bach approves this text**,
> in the same release as the real ad IDs, and set `PRIVACY_UPDATED` in `src/lib/site.ts` to that day.

## Privacy policy (`src/app/privacy/page.tsx`)

**Meta description:** "Matewise keeps your games and progress on your device. No accounts, no
analytics. The app shows at most one non-personalized ad a day."

**In short** (replaces the paragraph):

> We don't collect personal information. Matewise has no accounts, no analytics and no tracking. Your
> games, reviews and progress stay on your device. The iPhone and Android app shows at most one ad a
> day, from Google AdMob; the section on ads says what Google receives.

**New section "Ads (iPhone and Android app only)"**, after "When Matewise goes online":

> The app shows at most one ad a day, after you finish a lesson, and never on the first day you use
> it. Ads come from Google AdMob. We ask Google for non-personalized ads only, rated for general
> audiences.
>
> To show and measure these ads and to prevent fraud, Google may collect information from your
> device: a device identifier, your IP address (which gives a rough location) and how you interact
> with the ad. See [Google's privacy policy](https://policies.google.com/privacy) and
> [how Google uses information from apps that use its services](https://policies.google.com/technologies/partner-sites).
>
> In the EU, the UK and Switzerland, Google asks for your consent before any ad, and you can change
> your answer any time in Settings → Ad privacy choices.
>
> We don't track you across other companies' apps or websites, and we don't sell your data. Your
> games, reviews and progress still never leave your phone. The web demo shows no ads.

**Children** (replaces the line):

> Matewise collects no personal information from anyone, including children. Ads are never
> personalized for anyone and are limited to content rated for general audiences.

## Support page (`src/app/support/page.tsx`)

The answer that says "no ads" becomes:

> Yes. Every review is free, with no daily limit and no account. The app shows at most one short ad a
> day, after you finish a lesson.

## Store forms (when the listing is submitted)

- **App Store privacy label:** fill in from Google's
  [AdMob data-disclosure guide for iOS](https://developers.google.com/admob/ios/privacy/data-disclosure).
  Start from what Google's own SDK manifest declares (Google Mobile Ads 13.x, read from the pod on
  2026-12-08), all **not used for tracking**: Device ID, Coarse location, Advertising data and
  Product interaction (Google marks these *linked*), plus Crash data, Performance data and Other
  diagnostic data (*not linked*); purposes third-party advertising, developer advertising and
  analytics. Google's UMP consent SDK adds coarse location, performance and product interaction
  for app functionality, not linked. The app's own manifest (`mobile/app.json`) stays "collects
  nothing": the SDKs ship their own manifests, and Xcode merges them into the privacy report.
- **Play Data safety:** from Google's
  [Play data-disclosure guide](https://developers.google.com/admob/android/privacy/play-data-disclosure).
  "Contains ads: yes". Advertising ID: declared, used for advertising.
- **Age rating:** answer "contains ads" (ads are rated G, the app stays 4+ / Everyone). Not in
  Apple's Kids category or Play's Designed for Families programme.
