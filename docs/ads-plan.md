# One ad a day: plan (approved by Bach 2026-12-08, built behind a switch)

Bach, 2026-12-08: "Can we monetize with ads? 1 a day is fine." He approved this plan the same day.
It is built in `mobile/lib/ads/` with Google's test IDs. **Release builds show no ads until his real
AdMob IDs are filled in**, so the live privacy policy's "no ads" stays true until then. New legal
text ([docs/privacy-with-ads.md](privacy-with-ads.md)) goes live only after Bach approves it, in the
release that adds the real IDs.

**As built** (where it differs from or sharpens the plan below):
- `react-native-google-mobile-ads` is pinned to **17.0.0**: 17.1 and later need React Native 0.86,
  and the app is on 0.85. Move up with the next Expo SDK.
- Ads are rated **G** (not PG): App Review expects ads to fit the app's age rating, and the app is
  4+ / Everyone.
- The app's own iOS privacy manifest is unchanged. Google's SDKs ship their own manifests (no
  tracking, no tracking domains), and Xcode merges them. The store labels follow Google's manifest,
  which marks device ID, coarse location, advertising data and product interaction as *linked*.
- Settings shows a short "Ads" note whenever ads can run, plus the "Ad privacy choices" button where
  Google's consent rules apply.
- `LICENSE-EXCEPTION` holds the section 7 permission; the README points to it.

## What the player sees

**At most one full-screen ad a day, and only after a lesson is finished.** The ad shows when the
player taps **Done** on a lesson's last step (the takeaway), before the app goes back to the game.
Nothing else in the app ever shows an ad.

```
 Lesson · step 5 of 5             full-screen ad             vs DrNykterstein
┌──────────────────────────┐     ┌──────────────────┐       ┌──────────────────┐
│ Takeaway                 │     │ Ad        [×] 5s │       │ You 84%  Them 79%│
│ You missed a fork twice. │ ──► │                  │ ──►   │ [Make it a lesson]│
│ 2 positions added to     │ tap │   (Google ad)    │ close │                  │
│ your Training deck.      │Done │                  │       │   (board)        │
│ [ Back ]     [ Done ]    │     └──────────────────┘       └──────────────────┘
└──────────────────────────┘      only if all rules below pass; otherwise straight back
```

Why there:
- It's the end of a task. The player has finished the review and the lesson, and their mistakes are
  saved to Training. Google's interstitial guidance asks for exactly this: a natural pause after a
  finished task, never a surprise in the middle of one.
- It never blocks what the player came for. The review results and the lesson are already behind
  them. An ad before the lesson ("Make it a lesson") would stand between a player and the thing they
  just tapped, and an ad when the review finishes would pop up with no tap at all.
- It never touches a review, a puzzle, a drill, the Training deck or any board where the player is
  thinking.

The rules, all checked on the phone, with no server:
1. **Not on the first day.** No ad on the day the app was first opened, so a new player's first
   session is ad-free. The first-open date is saved on the phone at launch.
2. **At most one a day.** One per local calendar day, and at least 8 hours after the last one (so
   an ad at 23:55 isn't followed by another at 00:05).
3. **Only after a finished lesson,** and only if the ad has already loaded. The ad is loaded in the
   background while the player works through the lesson. If it isn't ready when they tap Done, the
   app goes straight back and tries again after the next lesson. A missed ad doesn't count.
4. **Never offline, never on the web demo.**
5. **Behind one switch.** `ADS_ENABLED` in `mobile/lib/ads/config.ts` turns all of it off. When it's
   off, the ads SDK never starts and nothing is asked or collected.

If too few players finish lessons, a second spot can be added later: the end of a Training session
("Review done → Done"). Still one ad a day in total.

**Settings** gets one new row, "Ad privacy choices". It appears only where Google's consent rules
apply (EU, UK, Switzerland) and reopens Google's consent form.

## How it's built

- **SDK:** `react-native-google-mobile-ads` (the same library Gambit Room uses, v17), with its Expo
  config plugin and Google's **UMP** consent form. It needs a native dev build; Expo Go can't run it.
- **Non-personalized ads only** (`requestNonPersonalizedAdsOnly: true`) and content rated **G or
  PG**. Nothing tracks the player across apps, so there is **no App Tracking Transparency prompt**.
- **Consent:** from the second day, the app asks Google whether consent is needed when it starts.
  Only players in the EU, UK and Switzerland see Google's form, once. With no answer or a "no", no ad
  is requested. Ads never assume consent.
- **Reuse from Gambit Room** (`clever-clash/src/monetization/ads.native.ts`): the consent set-up,
  the "check again after a new answer" logic, the load timeout and the watchdog. Matewise uses an
  **interstitial** instead of a rewarded ad, and a once-a-day rule instead of a 24-hour unlock.
- **Code:** `mobile/lib/ads/` with a pure `canShowAd(state, now)` for the rules (unit-tested: first
  day, same day, 8-hour gap, midnight, clock turned back, missing data), a small store for the dates
  (`kibitz:ads` in the existing key-value store), and the SDK wrapper. `lesson.tsx` changes in one
  place: the Done button.
- **IDs:** Google's **test** ad IDs until Bach's AdMob account exists. Debug builds always use test
  ads. Release builds refuse to start ads with test IDs, so a test ID can't ship by accident.
- **Checks before the PR:** unit tests for the rules, a native dev build on the simulator showing a
  test ad after a lesson, the consent form tested with Google's EU debug setting, `/code-review`.
  The PR is not merged without Bach's OK.

## What changes outside the code

The app now says "no ads" and "no data collected" in several places. All of these change in the same
release as the ads, and not before:

| Where | Today | After |
|---|---|---|
| Privacy policy, `src/app/privacy/page.tsx` (live at matewise-app.vercel.app/privacy) | "no accounts, no ads, no analytics and no tracking" | New ads section (draft below). Published only after Bach approves it, and only when the ad build ships. |
| Support page, `src/app/support/page.tsx` | "no daily limit, no account and no ads" | "Every review is free with no daily limit. The app shows at most one ad a day, after a finished lesson." |
| App Store privacy label | Data Not Collected | Filled in from Google's AdMob data-disclosure guide. Roughly: coarse location (from IP), device ID, product interaction, advertising data and diagnostics, collected by Google for advertising and analytics, **not** used for tracking (Google's manifest marks some types as linked). |
| Play Data safety | No data collected | The same, from Google's Play guide: approximate location, app interactions, diagnostics, device or other IDs, shared with Google for advertising, analytics and fraud prevention, encrypted in transit. "Contains ads: yes". The Advertising ID declaration is "yes, advertising". |
| iOS privacy manifest, `mobile/app.json` | `NSPrivacyCollectedDataTypes: []` | Unchanged: the Google SDKs bring their own manifests (checked: no tracking, no tracking domains), and Xcode merges them. |
| Age rating (`docs/store-readiness.md`) | "no ads" | Answer "contains ads". Keep the app out of the Kids category (Apple) and the "Designed for Families" programme (Play): both restrict ads. Chess suits all ages, so ads stay G/PG. |
| Store listing | — | Mention "one short ad a day". Play also shows its own "Contains ads" tag. |

Draft privacy text (for Bach to approve; nothing goes live before that):

> **Ads (iPhone and Android app only).** The app shows at most one ad a day, after you finish a
> lesson. Ads come from Google AdMob. We ask Google for non-personalized ads only. To show and
> measure these ads and to prevent fraud, Google may collect information from your device: a device
> identifier, your IP address (which gives a rough location) and how you interact with the ad. See
> [Google's privacy policy](https://policies.google.com/privacy) and
> [how Google uses information from apps that use its services](https://policies.google.com/technologies/partner-sites).
> In the EU, the UK and Switzerland, Google asks for your consent first; change your answer any time
> in Settings → Ad privacy choices. We don't track you across other apps or websites, and we don't
> sell your data. Your games and progress still never leave your phone. The web demo shows no ads.

## Licensing: AdMob in a GPL app

**The problem.** Matewise is GPL-3.0-or-later. The Google Mobile Ads SDK is closed source. Once
it's linked into the same app binary as our GPL code, the GPL asks us to offer the source of the
whole combined program, and Google's SDK has none. It isn't a "system library" either. So, as
written, the GPL doesn't allow shipping the two together.

**The fix for our own code.** Every commit in the repo is Bach's, so Bach (as copyright holder) can
grant an **additional permission** under GPL-3 section 7. It's a short notice in `LICENSE`, the
README and the source headers. It permits linking with the Google Mobile Ads SDK and Google's UMP
SDK and distributing the result, without making those SDKs GPL. It's the same pattern as the GCC
"runtime library exception" and the OpenSSL exceptions many GPL projects use. Two consequences:
- Outside contributions from now on come in under the same permission. The `README` says so, so a
  contributor's code can't later block the ads build.
- Anyone who forks the code may keep or drop the permission.

**Why Stockfish isn't affected.** We can't add a permission to Stockfish's code, because we don't
own it. We don't need to. Stockfish runs as its own program: a WebAssembly build inside a hidden
WebView, which our app talks to only by sending UCI text commands ("position …", "go depth 14") and
reading text replies. The FSF's own guidance treats programs that talk through pipes, sockets or
command lines like this as **separate programs in an aggregate**, not one combined work, as long as
they don't share complex internal data structures. A plain text protocol like UCI is the standard
example. So Stockfish stays under its own GPL-3: we keep crediting it on the About screen and linking
its source, and the ads SDK never links into it. If the engine ever moves to a **native module
linked into the app** (the fallback plan if real phones are too slow), this changes: Stockfish and the
ads SDK would then be in one binary, and the ads couldn't ship in that build without Stockfish's
authors' permission. Revisit this plan before that move.

This is our reading of the GPL and the FSF's FAQ. It isn't legal advice. It's worth a lawyer's look
if the app ever earns real money.

## What Bach does

1. **Sign off on this plan** (the spot, the rules, the licence permission).
2. **Create one AdMob account** (Cognito, or Bach personally; one account can also serve Gambit
   Room, which still uses test IDs). Add Matewise for iOS and Android, make one **interstitial** ad
   unit per platform, and send the 2 app IDs and 2 unit IDs. They aren't secret: they ship inside
   every copy of the app.
3. **In AdMob → Privacy & messaging**, publish a GDPR consent message (a few clicks). Add the
   app-ads.txt line to `matewise-app.vercel.app/app-ads.txt` (Claude can do this once the
   publisher ID exists).
4. **Approve the privacy-policy text** above (or edit it).
5. Later: the store forms (privacy label, Data safety, age rating) when the listing is submitted.
   Claude prepares the answers.

## Rough money (clearly a guess)

Per **1,000 daily users**: perhaps half finish a lesson on a given day, ads fill about 80–95% of
the time, and **non-personalized interstitials** typically pay somewhere around **$1–8 per 1,000
shown**, depending heavily on country (US, Canada and UK at the top; India, which has a big chess
audience, near the bottom). That gives roughly **$0.40–4 a day, so about $10–120 a month per 1,000
daily users**, most likely near the lower half until the audience is known. These are industry
ranges, not quotes. Real numbers appear in AdMob within a week of launch. AdMob pays out once the
balance passes US$100.

For scale: the fixed costs are Apple's US$99 a year and Google's US$25 once. A few thousand daily
users would cover them. Ads alone won't make this a business at one a day. A "Remove ads"
purchase or a supporter tier (as Chessigma does) can come later if Bach wants it. It isn't part of
this plan.
