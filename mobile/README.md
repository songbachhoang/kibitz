# Matewise for iPhone and Android

Expo app (expo-router, NativeWind, RN Reusables components). Shares the review logic with the web
app: `@lib/*` imports come from `../src/lib`.

```bash
npm install          # also fetches Stockfish's source and network for the native engine
npx expo run:ios     # dev build on a simulator or a plugged-in iPhone
npx expo run:android
npm run typecheck
npm run lint         # npx expo lint
```

Store builds go through EAS (`eas.json`: development, preview, production); what's left before
submission is in [docs/store-readiness.md](../docs/store-readiness.md). The name on screens is
`APP_NAME` in `lib/brand.ts`, and the home-screen name is `expo.name` in `app.json`; both say Matewise.

How the engine runs: in both apps, Stockfish 19 is compiled in (`modules/stockfish-native`: Swift and
Objective-C++ on iOS, Kotlin and JNI with CMake on Android) from the official `sf_19` source and its
full NNUE network (99 MB), which `scripts/fetch-stockfish.mjs` downloads and SHA-256-checks on
install into `modules/stockfish-native/ios/vendor/` (git-ignored; Android builds from the same
folder). The engine starts at launch on its own thread and runs Stockfish's UCI loop, searching on
up to 4 threads; `engine/native-engine.native.tsx` wraps it in the `Engine` class the web app uses
(`src/lib/uci.ts`), so `reviewGame()` runs unchanged, and `engine/session-mux.ts` keeps one
review's leftover search out of the next. On Android the network is copied out of the APK into the
app's files on first launch, since Stockfish reads it from a file.

`engine/native-engine.tsx` is the older engine, Stockfish as WebAssembly in a hidden WebView
(`scripts/build-engine.mjs` packs it on install); Metro only picks it where there's no
`.native.tsx`, so neither phone app ships its .wasm files.

Stockfish is GPL-3: https://github.com/official-stockfish/Stockfish (the WebAssembly build:
https://github.com/nmrugg/stockfish.js).
