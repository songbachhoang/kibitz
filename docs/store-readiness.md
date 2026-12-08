# Phone app: store readiness

Where the phone app (`mobile/`) stands against App Store and Google Play submission, and what waits
on Bach. "Kibitz" is a working name: this doc writes `{APP_NAME}` wherever the final name goes.

## Waiting on Bach

These block submission and only Bach can settle them.

- [ ] **The name.** Then the rename below (one sitting, ~15 minutes), the trademark check, and a
      domain for the privacy policy and support pages.
- [ ] **The bundle id / package name.** Today the placeholder `app.kibitz.mobile` on both
      platforms. It can't change once the app is in a store, so it should use a domain Bach
      controls (reverse-DNS, e.g. `com.<domain>.app`).
- [ ] **Stockfish is GPL-3.** The app ships Stockfish 19 (`stockfish` npm package, GPL-3.0). The
      usual way to ship it in the stores, as the Lichess app does, is to publish the whole app's
      source under GPL-3 and link to it from the app and the listing. That means making
      `songbachhoang/kibitz` public (or a public mirror of `mobile/` + `src/lib/`), which needs
      Bach's go-ahead. The other option is a non-GPL engine, which costs strength. The About screen
      already credits Stockfish and links its source.
- [ ] **Apple Developer Program** ($99/yr): enrol as an organisation (needs a D-U-N-S number,
      which takes days) or as an individual, so the seller name on the listing is right from day 1.
- [ ] **Google Play developer account** ($25 once). New personal accounts must run a closed test
      with at least 12 testers for 14 days before they can publish to production; an
      organisation account skips that.
- [ ] **Expo account** for EAS Build and Submit (free tier is enough to start).
- [ ] **Signing.** With EAS, `eas credentials` creates and stores the iOS distribution certificate,
      provisioning profile and the Android upload key on first build. Nothing to make by hand; it
      needs the Apple and Google accounts above.
- [ ] **Icon and splash art** once the name is chosen (requirements below).
- [ ] **Privacy policy and support URL**: both stores require a hosted privacy policy, even for an
      app that collects nothing. Needs the domain. Draft text can come from the data-safety answers
      below; legal text goes live only after Bach approves it.
- [ ] **Store category**: suggested Games → Board (primary) with Education (secondary); Bach's call.

## Done in the repo

- [x] **The name is one edit.** `mobile/lib/brand.ts` reads the display name and version from
      `app.json` and holds the tagline and engine source link. In-app text uses `APP_NAME` (About
      screen, Training's About link); no screen hard-codes the name.
- [x] **`mobile/eas.json`** with `development` (Debug simulator build / debug APK), `preview`
      (internal ad-hoc / APK) and `production` (store builds) profiles. Build numbers are kept by
      EAS (`appVersionSource: remote`, `autoIncrement` on production), so nobody bumps them by hand.
      `expo-dev-client` isn't installed, so the `development` build is a plain Debug app: it loads
      its JavaScript from Metro, so run `npx expo start` on the same Mac first. Add
      `expo-dev-client` if a dev-client launcher is wanted later.
- [x] **Release build checked on the iOS simulator** with the JS bundled and no Metro (see
      "Release check" below).
- [x] **Privacy manifest** (`ios.privacyManifests` in `app.json`): no tracking, no collected data,
      and the required-reason APIs that the bundled pods themselves declare (gathered from their
      `PrivacyInfo.xcprivacy` files after `pod install`):

      | API category | Reasons | Declared by |
      | --- | --- | --- |
      | UserDefaults | CA92.1 | react-native, expo-constants, expo-system-ui |
      | FileTimestamp | C617.1, 0A2A.1, 3B52.1 | react-native, boost/folly/glog, expo-file-system |
      | DiskSpace | E174.1, 85F4.1 | expo-file-system |
      | SystemBootTime | 35F9.1 | react-native, boost |

      Expo's default manifest left out the expo-file-system ones. Re-run the gathering after adding
      native packages (the phone-import work adds notifications and background tasks):
      `find ios/Pods node_modules -name PrivacyInfo.xcprivacy` and merge any new categories.
- [x] **Export compliance:** `ios.config.usesNonExemptEncryption: false` →
      `ITSAppUsesNonExemptEncryption = NO` in Info.plist (the app uses only HTTPS from the OS).
- [x] **Usage descriptions:** none. The app asks for no camera, photos, location, contacts,
      microphone or tracking permission, so Info.plist has no `NS…UsageDescription` strings.
      Notifications (phone-import) need no Info.plist string on iOS; background refresh needs
      `UIBackgroundModes`, which its config plugin adds.
- [x] **iPhone only for now** (`supportsTablet: false`): no screen has been laid out or checked on
      iPad, and an iPad build would need its own screenshots and iPad review. Turn it back on once
      the screens are checked on an iPad simulator.
- [x] **Android permissions:** `blockedPermissions` removes `SYSTEM_ALERT_WINDOW` and the
      external-storage pair that Expo adds by default; the app uses none of them, and Play review
      asks about each. The release manifest keeps `INTERNET` and `VIBRATE` (haptics).
- [x] **About screen** (`mobile/app/about.tsx`, linked from Training): name, version, Stockfish
      GPL-3 credit with its source link, Lichess puzzle and opening databases (CC0).
- [x] **Mobile lint:** `npx expo lint` passes with the Expo flat config (`mobile/eslint.config.js`).
      Two rules are adjusted there, with reasons: `react/no-unescaped-entities` is off (an
      apostrophe in `<Text>` is plain text in React Native) and `require()` is allowed for the
      `.wasm` assets. Six React Compiler diagnostics stay as warnings because the compiler isn't
      enabled: `Date.now()` during render in `app/index.tsx` (2), `app/review.tsx` (2) and
      `app/train.tsx` (1), and a `useMemo` the compiler would skip in `app/concepts/[id].tsx`.
      Fix them (read the time in state or an effect) before turning on `experiments.reactCompiler`.

### Versions

- **Version** (`CFBundleShortVersionString` / `versionName`) = `expo.version` in `app.json`,
  today `1.0.0`. Bump it by hand for each store release.
- **Build number** (`CFBundleVersion` / `versionCode`) is stored on EAS's servers and incremented
  on every production build. Local builds (`expo prebuild`, Xcode) show `1`; that's expected.
  On first `eas build`, EAS asks to seed it; answer 1.

## Renaming

The display name is one edit; the other values belong to the same rename and must be set before
the first store upload, because the stores never let them change afterwards.

| Where | Key | Today | Notes |
| --- | --- | --- | --- |
| `mobile/app.json` | `expo.name` | `Kibitz` | Name under the icon; `brand.ts` and the About screen follow it. Keep it ≤ 12 characters or iOS truncates it on the home screen. |
| `mobile/app.json` | `expo.slug` | `kibitz` | Expo project slug (EAS project URL). Lowercase. |
| `mobile/app.json` | `expo.scheme` | `kibitz` | Deep-link scheme (`kibitz://…`). Nothing links to it yet. |
| `mobile/app.json` | `expo.ios.bundleIdentifier` | `app.kibitz.mobile` | Permanent once uploaded. |
| `mobile/app.json` | `expo.android.package` | `app.kibitz.mobile` | Permanent once uploaded. |
| `mobile/assets/images/icon.png` | | template atom icon | 1024×1024, see "Icon and splash". |
| `mobile/assets/images/adaptive-icon.png` | | template | Android foreground layer. |
| `mobile/assets/images/splash.png` | | template | Splash image, see below. |
| `mobile/package.json` | `name` | `kibitz-mobile` | Cosmetic, optional. |
| Xcode scheme / folder | `ios/Kibitz…` | | Generated from `expo.name` by `npx expo prebuild --clean`; nothing to edit. |

Don't rename these with the app: the `kibitz:` keys in `mobile/lib/store.ts` (players would lose
their saved deck and progress), the `__kibitz*` engine-bridge functions and the
`engine.kibitz.local` WebView base URL (internal, never shown).

After the edit: `npx expo prebuild --clean -p ios`, `pod install`, rebuild, check the home-screen
name and the About screen.

## Icon and splash

The current images are the starter template's (a React-style atom on black). They're valid sizes
but must be replaced before submission; they'd also read as another company's logo.

- **iOS icon:** `icon.png`, 1024×1024 PNG, square corners (iOS rounds them), no transparency. Expo
  generates every size from it. The current file is fully opaque but has an alpha channel; Expo
  flattens it, but the new art should be exported without alpha.
- **Android adaptive icon:** `adaptive-icon.png` 1024×1024 foreground with the artwork inside the
  central ~66% safe zone, plus `android.adaptiveIcon.backgroundColor`. Add a monochrome layer
  (`android.adaptiveIcon.monochromeImage`) for Android 13 themed icons.
- **Splash:** `splash.png` is drawn centred at its own size (`resizeMode: contain`) on
  `backgroundColor`. A ~1024×1024 transparent PNG of the mark works; add a dark variant
  (`expo-splash-screen` plugin `dark: { image, backgroundColor }`) since the app follows the system
  theme and the splash is white today.
- **Play Store:** a separate 512×512 icon and a 1024×500 feature graphic.

## Release check

Release configuration, iOS simulator, JS bundled into the app, Metro not running:

Checked 2026-12-08 on the iPhone 17 simulator (iOS 26.5), Expo SDK 56, RN 0.85:

- The app bundle holds `main.jsbundle` (5.5 MB), `stockfish-full.wasm` (99 MB),
  `stockfish-lite.wasm` (1.8 MB), the merged `PrivacyInfo.xcprivacy` and
  `ITSAppUsesNonExemptEncryption = false`.
- The full Stockfish 19 network loaded from the bundle in 2.5 s (no fallback to lite).
- The 85-ply sample game reviewed completely: 86 positions at depth 14 + 12 rechecked at 18,
  opening named (B51 Sicilian, Moscow Variation), accuracy 94% / 92%. It took 56.9 s because the
  Mac was running other builds (load average 300–600); the unloaded figure from the engine work
  is 25.3 s.
- "Make it a lesson" opened the lesson (story, eval graph, plans card, the serif font).
- Training and the About screen opened; the About title and body show the name from `app.json`.

Nothing broke only in Release, so no fixes were needed. To repeat the check:

```bash
cd mobile && npx expo prebuild -p ios --no-install && (cd ios && pod install)
cd ios && xcodebuild -workspace Kibitz.xcworkspace -scheme Kibitz -configuration Release \
  -sdk iphonesimulator -derivedDataPath build/dd ARCHS=arm64 ONLY_ACTIVE_ARCH=YES
xcrun simctl install booted build/dd/Build/Products/Release-iphonesimulator/Kibitz.app
xcrun simctl launch booted app.kibitz.mobile
```

(`ARCHS=arm64` skips the Intel slice; without it the build compiles everything twice.)

## Store listing draft

Fields with their limits. `{APP_NAME}` stays a placeholder until the name is chosen.

- **Name** (App Store 30, Play 30): `{APP_NAME}`, or `{APP_NAME}: Chess Game Review`.
- **Subtitle** (App Store, 30): `Review games, learn from them` (29).
- **Short description** (Play, 80): `Free unlimited chess game review that turns your mistakes into lessons.` (72)
- **Promotional text** (App Store, 170): `Review every game you play with Stockfish 19 on your phone, free and unlimited. Then replay the moments that decided it until they stick.`
- **Keywords** (App Store, 100, comma-separated, no spaces, don't repeat the name):
  `chess,game review,analysis,stockfish,lessons,puzzles,openings,tactics,coach,blunder,trainer`
- **Description** (4000):

  > {APP_NAME} reviews your chess games for free, as many as you like, with Stockfish 19 running
  > on your phone. No account and no server: your games and progress stay on your device.
  >
  > Every review becomes a lesson. Instead of a comment on every move, you get the story of the
  > game by phase, the two or three moments that decided it to replay as "find the move", and one
  > takeaway to carry into your next game.
  >
  > • Move labels from best to blunder, plus great and brilliant moves, with accuracy for each side
  > • Plain-language reasons: the piece left hanging, the fork you missed, the king you weakened
  > • Your turning points come back on a spaced schedule until you find them first time
  > • Your pattern: what keeps costing you across your last games
  > • Practice puzzles by theme from the Lichess puzzle database
  > • A concept library and plans for common openings and pawn structures
  >
  > {APP_NAME} uses Stockfish (GPL-3). Source: {SOURCE_URL}

  Add the import line (Chess.com / Lichess usernames) once phone import ships.
- **Support URL**, **marketing URL**, **privacy policy URL**: need the domain.
- **Age rating:** 4+ (App Store) / Everyone (IARC questionnaire on Play): no user content, no
  chat, no ads, no purchases.
- **App Privacy ("nutrition label")**: likely *Data Not Collected*. **Play Data safety:** likely no
  data collected or shared. Today the app talks to no server of ours. Phone import will send the
  username a player types to Chess.com's or Lichess's public API. Confirm the answers against the
  import code once it ships, because both stores have their own rules on data sent to third
  parties. Recheck too if analytics or crash reporting is added.
- **Copyright:** `2026 {company}`.
- **App Review notes:** "No sign-in. Tap a sample game, then Review this game, then Make it a
  lesson. The chess engine runs on the device." Add import instructions once it ships.

## Screenshots

iPhone only, so no iPad set is needed while `supportsTablet` is off.

- **App Store:** the 6.9" set is required: 1320×2868 portrait (iPhone 17 Pro Max simulator), 3 to
  10 images. Apple scales it down for smaller phones.
- **Play Store:** 2 to 8 phone screenshots, 1080×1920 or larger (9:16), plus the feature graphic.

Suggested set, once import and the real home screen exist:
1. A finished review: accuracy for both sides, move labels, eval graph.
2. A mistake explained on the board, with the best-move arrow.
3. The lesson's "find the move" puzzle.
4. Training: your pattern and the turning-point deck.
5. Opening and pawn-structure plans.
6. Import by username (after phone import ships).

Take them from a Release build on the simulator (`xcrun simctl io booted screenshot`) with sample
data that isn't a real person's account.

## Before submission, also

- **The home screen is the week-1 "Engine check"** (timing badge, "Under 30 s"). It needs to
  become the real home (imported games list) before review; Apple rejects apps that look like
  tests or demos (guideline 2.1 / 4.2).
- **App size:** the full Stockfish network adds 99 MB. Check the App Store Connect size report on
  the first upload; anything over 200 MB asks for Wi-Fi on cellular downloads.
- **Real-device checks** still open from the native plan: an 85-ply review under 30 s on a real
  iPhone and a mid-range Android.

## Android (not checked on this Mac)

There's no Android SDK or emulator here, so nothing Android has been built or run. When there is:

- [ ] `eas build -p android --profile preview` (or `npx expo run:android --variant release`) and
      install the APK on an emulator and a mid-range phone.
- [ ] The engine loads: the 99 MB `.wasm` is read from the APK's assets via `expo-asset`; check
      it extracts and the WebView worker starts, and that the lite fallback kicks in on low memory.
- [ ] A sample game reviews in under 30 s on a mid-range phone; a lesson opens.
- [ ] Back button and gesture navigation on every screen; dark mode; the system font-size setting.
- [ ] The release manifest lists only `INTERNET` and `VIBRATE` (plus whatever phone import adds,
      e.g. `POST_NOTIFICATIONS`).
- [ ] Target SDK meets Play's current requirement: read `targetSdkVersion` in the generated
      `android/build.gradle` / `gradle.properties` and compare it with Play Console's notice (the
      minimum rises every August).
- [ ] Play Console: data safety form, content rating, target audience, closed test track.
