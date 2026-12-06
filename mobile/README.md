# Kibitz for iPhone and Android

Expo app (expo-router, NativeWind, RN Reusables components). Shares the review logic with the web
app: `@lib/*` imports come from `../src/lib`.

```bash
npm install          # also packs Stockfish for the engine WebView (scripts/build-engine.mjs)
npx expo run:ios     # dev build on a simulator or a plugged-in iPhone
npx expo run:android
npm run typecheck
```

How the engine runs: `engine/native-engine.tsx` mounts one hidden WebView (`<EngineHost />` in the
root layout). The app reads `assets/engine/stockfish.wasm` once and hands it to the page, which starts
Stockfish 19 lite as a Web Worker from blob URLs. `createNativeEngine()` returns the same `Engine`
class the web app uses (`src/lib/uci.ts`), so `reviewGame()` runs unchanged.

Stockfish is GPL-3 (https://github.com/nmrugg/stockfish.js).
