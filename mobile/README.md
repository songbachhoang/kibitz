# Matewise for iPhone and Android

Expo app (expo-router, NativeWind, RN Reusables components). Shares the review logic with the web
app: `@lib/*` imports come from `../src/lib`.

```bash
npm install          # also packs Stockfish for the engine WebView (scripts/build-engine.mjs)
npx expo run:ios     # dev build on a simulator or a plugged-in iPhone
npx expo run:android
npm run typecheck
npm run lint         # npx expo lint
```

Store builds go through EAS (`eas.json`: development, preview, production); what's left before
submission is in [docs/store-readiness.md](../docs/store-readiness.md). The name on screens is
`APP_NAME` in `lib/brand.ts`, and the home-screen name is `expo.name` in `app.json`; both say Matewise.

How the engine runs: `engine/native-engine.tsx` mounts one hidden WebView (`<EngineHost />` in the
root layout). The app reads `assets/engine/stockfish-full.wasm` (Stockfish 19, full NNUE network,
99 MB) a few MB at a time and hands each piece to the page, which joins them and starts Stockfish as
a Web Worker from blob URLs. If the full network can't load (the page fails, or the OS ends it for
memory), the app falls back to `stockfish-lite.wasm` (1.8 MB). `createNativeEngine()` returns the
same `Engine` class the web app uses (`src/lib/uci.ts`), so `reviewGame()` runs unchanged.

Stockfish is GPL-3 (https://github.com/nmrugg/stockfish.js).
