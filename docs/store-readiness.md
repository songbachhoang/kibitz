# Phone app: store readiness

Where the phone app (`mobile/`) stands against App Store and Google Play submission, and what waits
on Bach. The name is **Matewise** (Bach's choice, 2026-12-08). The app, its store identifiers and
the web demo all use it since the rename (see "Renaming").

## Waiting on Bach

These block submission and only Bach can settle them.

- [x] **The name:** Matewise, chosen 2026-12-08. A search of the US (USPTO) and Canadian (CIPO)
      trademark databases on 2026-12-08 found no "matewise" mark; not a legal clearance, and other
      store countries are unchecked (Bach).
- [ ] **Register `matewise.app`** (Bach). It was unregistered on 2026-12-08; `matewise.com` is
      taken. It hosts the privacy policy and support pages, and backs the bundle id.
- [x] **iOS bundle id** `app.matewise.ios`: fixed for good since the App Store Connect record
      (6844407951) was made on 2026-12-08.
- [ ] **Android package** `app.matewise.android`: becomes permanent at the first Play upload, under
      whichever Google developer account Bach picks.
- [x] **Stockfish is GPL-3.** The app ships Stockfish 19 (`stockfish` npm package, GPL-3.0), so
      Matewise is published under GPL-3.0-or-later like the Lichess app: `songbachhoang/kibitz` is
      public since 2026-12-08, licence in `LICENSE`. The listing and the About screen link to the
      source.
- [x] **Apple account:** published under **Cognito Technology Canada** (team 2W38VTN474, Bach's
      choice 2026-12-08), so Cognito is the seller; an app moves to another team only after its first
      release. App Store Connect app **6844407951**, store name **"Matewise: Chess Review"**
      ("Matewise" alone is taken on the App Store), SKU `matewise`, bundle id `app.matewise.ios`
      registered with Push Notifications. Internal TestFlight group "Matewise internal".
- [ ] **Google Play developer account** ($25 once). New personal accounts must run a closed test
      with at least 12 testers for 14 days before they can publish to production; an
      organisation account skips that.
- [ ] **Expo account** for EAS Build and Submit (free tier is enough to start).
- [ ] **Signing.** With EAS, `eas credentials` creates and stores the iOS distribution certificate,
      provisioning profile and the Android upload key on first build. Nothing to make by hand; it
      needs the Apple and Google accounts above.
- [x] **Icon, splash and Play feature graphic** for Matewise (2026-12-08; see "Icon and splash").
- [x] **Privacy policy and support URL** (live 2026-12-08, text approved by Bach):
      `https://matewise-app.vercel.app/privacy` and `/support`, served by the web demo
      (`src/app/privacy`, `src/app/support`; contact `info@livesoft.ca` in `src/lib/site.ts`). The
      About screen links both. Move to `matewise.app` if it's registered (`WEB_URL` in
      `mobile/lib/brand.ts`).
- [ ] **Store category**: suggested Games → Board (primary) with Education (secondary); Bach's call.

## Done in the repo

- [x] **The in-app name is one constant.** `mobile/lib/brand.ts` holds `APP_NAME = 'Matewise'`,
      the tagline and the engine source link, and reads the version from `app.json`. In-app text
      uses `APP_NAME` (About screen, Training's About link); no screen hard-codes the name. The
      home-screen name comes from `app.json` and changes in the rename PR.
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

**Done 2026-12-08** in one PR after the five slice 4 PRs merged; `mobile/lib/brand.test.ts`
keeps `expo.name` equal to `APP_NAME` and pins the identifiers. The table below is what changed,
kept as the record. The bundle id and package must be final before the first store upload: the
stores never let them change afterwards. Still separate: renaming the GitHub repo and the Vercel
project.

**Phone app: must change**

| Where | Key | Today | Becomes |
| --- | --- | --- | --- |
| `mobile/app.json` | `expo.name` | `Kibitz` | `Matewise` (8 characters, fits under the icon). Must equal `APP_NAME` in `mobile/lib/brand.ts`. |
| `mobile/app.json` | `expo.slug` | `kibitz` | `matewise` (EAS project; set before the first `eas build`, which links the project) |
| `mobile/app.json` | `expo.scheme` | `kibitz` | `matewise` (deep links `matewise://…`; check nothing new links to `kibitz://`) |
| `mobile/app.json` | `expo.ios.bundleIdentifier` | `app.kibitz.mobile` | suggested `app.matewise.ios`, final per Bach's Apple account |
| `mobile/app.json` | `expo.android.package` | `app.kibitz.mobile` | suggested `app.matewise.android`, final per Bach's Google account |
| `mobile/assets/images/icon.png`, `adaptive-icon.png`, `splash.png` | | starter template art | done: Matewise board-corner icon, see "Icon and splash" |
| `mobile/README.md` | title | `Kibitz for iPhone and Android` | `Matewise for iPhone and Android` |

Also grep the branch for `Kibitz` at that time: the phone-import work may add strings such as
an API User-Agent.

**Phone app: optional / cosmetic:** `mobile/package.json` `name` (`kibitz-mobile`), the comment in
`mobile/lib/store.ts`. The Xcode project folder `ios/Kibitz…` is generated from `expo.name` by
`npx expo prebuild --clean` (git-ignored, nothing to edit).

**Must NOT change:** the `kibitz:` keys in `mobile/lib/store.ts` (players would lose their saved
deck and progress), the `__kibitz*` engine-bridge functions and the `engine.kibitz.local` WebView
base URL (internal, never shown).

**Web demo, repo, docs (Bach's call whether they're in the same PR):** `README.md` title,
`src/app/layout.tsx` page title, `src/components/site-header.tsx` wordmark and comment,
`src/components/GamesHome.tsx` and `src/components/ReviewClient.tsx` copy, the
`src/app/api/import/[source]/route.ts` User-Agent, the `globals.css` comment, `PLAN.md`; the
repo name `songbachhoang/kibitz` and the Vercel project `oss-free/kibitz` (GitHub redirects the
old repo URL, Vercel's `kibitz-lac.vercel.app` URL stays unless re-aliased).

After the edit: `npx expo prebuild --clean -p ios`, `pod install`, rebuild, check the home-screen
name and the About screen; then re-check that `APP_NAME` and `expo.name` match.

## Icon and splash

The icon is a 2×2 board corner on navy (`#1a2747`) with a king, queen, rook and knight: navy pieces
on the light squares, white pieces on the dark ones. The pieces are drawn for Matewise (no
third-party piece set). Every image comes from one script; edit it and re-run rather than editing
PNGs by hand:

```bash
node docs/brand/make-icons.mjs   # needs rsvg-convert and ImageMagick
```

It writes the source SVGs to `docs/brand/svg/` and these images:

- **iOS icon:** `icon.png`, 1024×1024, square corners (iOS rounds them), no alpha channel (App Store
  Connect rejects one; `docs/brand/icons.test.ts` checks it).
- **Android adaptive icon:** `adaptive-icon.png` (the board fits the 66 dp safe circle) on
  `android.adaptiveIcon.backgroundColor` `#1a2747`, plus `adaptive-monochrome.png` for Android 13
  themed icons.
- **Splash:** `splash.png` is the rounded navy tile, 120 pt wide, on white (light) or `#0a0a0a`
  (dark, the app's dark background).
- **Web favicon:** `favicon.png`, 48×48.
- **Play Store:** `docs/brand/play-icon-512.png` (kept out of `mobile/assets` because everything
  there is bundled into the app) and `docs/brand/play-feature-graphic.png`, 1024×500, no alpha: the
  wordmark and tagline on the left, the board on the right. Its layout is
  `docs/brand/feature-graphic.html`, set in Inter (`docs/brand/fonts/`, OFL); the script renders it
  with headless Chrome.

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
- Training and the About screen opened; the About title and body showed `APP_NAME` (then read from `app.json`; it's now the
  `'Matewise'` constant, a one-string change).

Nothing broke only in Release, so no fixes were needed.

**Also check on the newest iOS.** Build 3 passed the check above on iOS 26.5 but crashed at
launch on iOS 27 (`_UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption`): iOS 27 kills
apps built with its SDK that don't use UIScene. `plugins/with-scene-lifecycle.js` fixes that until
Expo SDK 58. Install the newest simulator runtime with `xcodebuild -downloadPlatform iOS` and run
the check there too. To repeat the check:

```bash
cd mobile && npx expo prebuild -p ios --no-install && (cd ios && pod install)
cd ios && xcodebuild -workspace Matewise.xcworkspace -scheme Matewise -configuration Release \
  -sdk iphonesimulator -derivedDataPath build/dd ARCHS=arm64 ONLY_ACTIVE_ARCH=YES
xcrun simctl install booted build/dd/Build/Products/Release-iphonesimulator/Matewise.app
xcrun simctl launch booted app.matewise.ios
```

(`ARCHS=arm64` skips the Intel slice; without it the build compiles everything twice.)

## TestFlight upload (iOS)

The first build (1.0.0 (1)) went up on 2026-12-08. No Apple ID is signed in to Xcode on this Mac;
Cognito's App Store Connect API key signs and uploads instead. Set `ASC_KEY_ID` and
`ASC_ISSUER_ID` to that key's ids (App Store Connect → Users and Access → Integrations); its
`.p8` file stays in `~/.appstoreconnect/private_keys/` on the build Mac and never in the repo.

```bash
K=(-authenticationKeyPath ~/.appstoreconnect/private_keys/AuthKey_$ASC_KEY_ID.p8
   -authenticationKeyID $ASC_KEY_ID -authenticationKeyIssuerID $ASC_ISSUER_ID)
OUT=/Volumes/DevBuild/ios-build/kibitz   # the drive's real path, not a symlink
(cd mobile && npx expo prebuild -p ios --no-install)   # mobile/ios is generated: carries app.json changes
cd mobile/ios && xcodebuild -workspace Matewise.xcworkspace -scheme Matewise -configuration Release \
  -destination 'generic/platform=iOS' -derivedDataPath $OUT/dd-release -archivePath $OUT/Matewise.xcarchive \
  DEVELOPMENT_TEAM=2W38VTN474 CODE_SIGN_STYLE=Automatic -allowProvisioningUpdates "${K[@]}" archive
xcodebuild -exportArchive -archivePath $OUT/Matewise.xcarchive -exportOptionsPlist ExportOptions.plist \
  -exportPath $OUT/ipa -allowProvisioningUpdates "${K[@]}"   # method app-store-connect, team 2W38VTN474
xcrun altool --upload-app -f $OUT/ipa/Matewise.ipa -t ios --apiKey $ASC_KEY_ID --apiIssuer $ASC_ISSUER_ID
```

Bump `expo.ios.buildNumber` in `app.json` before each new upload; the prebuild step writes it (and
the icon and splash) into the ignored `mobile/ios` project. A cold archive can print
"failed with exit code 0 … ARCHIVE FAILED" from script phases; re-run it and use the archive that
says ARCHIVE SUCCEEDED. EAS cloud builds aren't set up: they need an interactive Apple sign-in once
to create a distribution certificate.

## Store listing draft

Fields with their limits.

- **Name** (App Store 30, Play 30): `Matewise: Chess Review` (App Store record; `Matewise` alone is
  taken there). The name under the icon stays `Matewise`.
- **Subtitle** (App Store, 30): `Review games, learn from them` (29).
- **Short description** (Play, 80): `Free unlimited chess game review that turns your mistakes into lessons.` (72)
- **Promotional text** (App Store, 170): `Review every game you play with Stockfish 19 on your phone, free and unlimited. Then replay the moments that decided it until they stick.`
- **Keywords** (App Store, 100, comma-separated, no spaces, don't repeat the name):
  `chess,game review,analysis,stockfish,lessons,puzzles,openings,tactics,coach,blunder,trainer`
- **Description** (4000):

  > Matewise reviews your chess games for free, as many as you like, with Stockfish 19 running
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
  > Matewise is free software (GPL-3) and uses Stockfish. Source: https://github.com/songbachhoang/kibitz

  Add the import line (Chess.com / Lichess usernames) once phone import ships.
- **Support URL**, **marketing URL**, **privacy policy URL**: `https://matewise-app.vercel.app/support`,
  `https://matewise-app.vercel.app`, `https://matewise-app.vercel.app/privacy` (move to `matewise.app`
  once registered, and update `WEB_URL` in `mobile/lib/brand.ts`).
- **Age rating:** 4+ (App Store) / Everyone (IARC questionnaire on Play): no user content, no
  chat, no purchases. Ads: "no" while release builds have no real AdMob IDs (they show none);
  "contains ads" from the release that adds them ([docs/privacy-with-ads.md](privacy-with-ads.md)).
- **App Privacy ("nutrition label")**: likely *Data Not Collected*. **Play Data safety:** likely no
  data collected or shared. Today the app talks to no server of ours. Phone import will send the
  username a player types to Chess.com's or Lichess's public API. Confirm the answers against the
  import code once it ships, because both stores have their own rules on data sent to third
  parties. Recheck too if analytics or crash reporting is added. The release that turns on ads
  changes both forms: see [docs/privacy-with-ads.md](privacy-with-ads.md). Builds before then
  already contain Google's ads SDK, switched off (no real IDs, so it never starts, and Android blocks
  the advertising ID), but its own iOS privacy manifest is still in the binary and lists the data it
  *would* collect. Before submitting a build with "Data Not Collected", open Xcode's privacy report
  for the archive and be ready to explain in App Review notes that the SDK is inactive; if Apple
  objects, declare Google's types or ship that build without the SDK.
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
