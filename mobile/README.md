# Matewise for iPhone and Android

Expo app (expo-router, NativeWind, RN Reusables components). Shares the review logic with the web
app: `@lib/*` imports come from `../src/lib`.

```bash
npm install          # also packs Stockfish for the engine WebView (scripts/build-engine.mjs)
npx expo start       # Metro, for the cloud-built development app (see below)
npm run typecheck
npm run lint         # npx expo lint
```

Store builds go through EAS (`eas.json`: development, development-simulator, e2e-test, preview,
production); what's left before submission is in
[docs/store-readiness.md](../docs/store-readiness.md). The name on screens is `APP_NAME` in
`lib/brand.ts`, and the home-screen name is `expo.name` in `app.json`; both say Matewise.

## Testing without local builds

A native iOS build on this Mac costs ~6 GB of build output per checkout, and every simulator
runtime Xcode pulls is several GB more. Day-to-day testing doesn't need either: the native app is
built once in Expo's cloud, and each branch only changes JavaScript, which Metro serves.

**The loop**

1. **Build once in the cloud** (`expo-dev-client` is installed, so it's a development app with a
   launcher that connects to Metro):
   ```bash
   eas build -p ios --profile development              # for Bach's iPhone (internal distribution)
   eas build -p ios --profile development-simulator    # only if a simulator is ever needed
   ```
   Install on the iPhone from the link or QR code the build page shows.
2. **Every JS-only branch reuses that build.** In the branch's checkout run `npx expo start`, open
   the Matewise development app on the iPhone and pick the Metro server (same Wi-Fi), or scan the
   QR code. No Xcode, no Pods, no `mobile/ios` folder. Several worktrees can share the one app:
   only one Metro runs at a time on the default port, so stop one before starting another (or
   pass `--port`).
3. **Pull requests are tested in the cloud.** `.eas/workflows/e2e-ios.yml` runs on every PR that
   touches `mobile/**` or `src/lib/**`: it builds (or reuses) an `e2e-test` simulator app and runs
   the Maestro flows in `.maestro/` on an Expo-hosted simulator.
4. **A new native build only when native code changes**: a new or upgraded package with native
   code, a config plugin (`plugins/`), or native fields in `app.json` (permissions, icons, bundle
   id, entitlements). To check, `eas fingerprint:compare --build-id <installed build id>
   --environment development` compares this checkout with the build on the phone: same
   fingerprint, Metro is enough; different, rebuild `development` in the cloud (step 1), not
   locally.

Local `npx expo run:ios` / `xcodebuild` is now only for debugging native code itself. Before one,
check `df -h /System/Volumes/Data` (a native-build worktree needs ~10 GB), put build output on the
`DevBuild` drive, reuse the one booted simulator and never boot another. The TestFlight recipe in
`docs/store-readiness.md` still builds locally until EAS has the Apple credentials (below).

**Maestro flows** (`.maestro/`, run by the workflow; `appId` is `app.matewise.ios`):

- `smoke.yaml` (tag `smoke`): fresh install → welcome screen → "Try a sample game" → the engine
  screen opens and Stockfish loads.
- `review-sample-game.yaml` (tag `core`): the core path. Review the sample game with Stockfish on
  the device, then "Make it a lesson" and check the lesson's eval graph.

Both run offline (no Chess.com or Lichess calls). Add `testID`s if a flow starts matching the wrong
text. To run one by hand without a local simulator: `eas workflow:run .eas/workflows/e2e-ios.yml`.

**Build profiles** (`eas.json`)

| Profile | What it is | Used for |
| --- | --- | --- |
| `development` | dev client, Debug, ad-hoc signed for registered devices | Bach's iPhone, daily testing with Metro |
| `development-simulator` | same, as a simulator `.app` | a cloud or (rarely) local simulator |
| `e2e-test` | Release JS bundled, simulator `.app`, no signing (`withoutCredentials`) | the Maestro workflow |
| `preview` | Release, ad-hoc signed | testers without Metro |
| `production` | store build, build number auto-incremented | TestFlight / App Store |

**Expo plan limits** (expo.dev/pricing, read 2026-12-08):

- **Free:** 15 iOS and 15 Android builds a month, low-priority queue (Expo warns of 90+ minute waits
  at peak), 45-minute build timeout, one macOS build at a time. Workflows themselves are free;
  a build job inside a workflow uses the same 15 builds, and other jobs (fingerprint, repack) share
  60 CI/CD minutes a month. **Maestro test jobs are not available on Free**, so the PR workflow
  fails at its `maestro` job until the plan changes. Free accounts can't run into overage charges.
- **Starter, $19/month:** $45 of build credit (an iOS build is $2 on a medium worker, so about 22),
  high-priority queue, 2-hour timeout, two macOS builds at a time, cloud simulators. Maestro jobs
  are $0.05 each plus CI/CD minutes (macOS medium $0.075/min, Linux medium $0.018/min).
- Rough cost per PR on Starter (estimate, not measured yet): without a native change, a repack and
  ~10 minutes of Maestro on macOS, about $1; with a native change, add a $2 iOS build.

**Only Bach can do these** (nobody else should handle the Apple password or 2FA):

1. `eas login` in a terminal on this Mac with the Expo account that should own Matewise (the
   CLI is currently signed in as `songbachqn`; decide whether it's that account or a Cognito
   organization), then `cd mobile && eas init` to create and link the project. It writes
   `extra.eas.projectId` (and `owner`, if it's an organization) into `app.json`; commit that.
2. **Apple credentials for EAS.** Either `eas credentials -p ios` (or the first
   `eas build --profile development`) and sign in to the Apple Developer account for team
   2W38VTN474 when asked, or give EAS the App Store Connect API key already used for TestFlight,
   so EAS can create the distribution certificate and ad-hoc provisioning profile itself.
3. **Register the iPhone**: `eas device:create`, open the link on the iPhone and install the
   profile it offers. Ad-hoc builds only install on registered devices; after adding a device,
   rebuild `development` so the profile includes it.
4. **Link GitHub**: on expo.dev → the project → GitHub, install the Expo GitHub app on
   `songbachhoang/kibitz` and set **Base directory** to `mobile` (the Expo project isn't at the
   repo root; without it no workflow or GitHub build finds `eas.json`).
5. **Pick a plan**: Starter ($19/month) for the Maestro PR checks, or stay on Free and use only the
   cloud builds plus the iPhone loop.

The first workflow run will also confirm two things only a real run can: that `paths` in
`on.pull_request` match from the repository root (if a mobile PR doesn't start a run, remove the
`paths` block), and how long the review flow takes on Expo's simulator (its wait is 5 minutes).

How the engine runs: `engine/native-engine.tsx` mounts one hidden WebView (`<EngineHost />` in the
root layout). The app reads `assets/engine/stockfish-full.wasm` (Stockfish 19, full NNUE network,
99 MB) a few MB at a time and hands each piece to the page, which joins them and starts Stockfish as
a Web Worker from blob URLs. If the full network can't load (the page fails, or the OS ends it for
memory), the app falls back to `stockfish-lite.wasm` (1.8 MB). `createNativeEngine()` returns the
same `Engine` class the web app uses (`src/lib/uci.ts`), so `reviewGame()` runs unchanged.

Stockfish is GPL-3 (https://github.com/nmrugg/stockfish.js).
