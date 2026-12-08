# Matewise

Free, unlimited chess game review that teaches. Import your Chess.com or Lichess games, review them
with Stockfish on your own device, replay the moments that decided each game, and track your
progress.

- `mobile/`: the iPhone and Android app (Expo, React Native). See [mobile/README.md](mobile/README.md).
- `src/lib/`: the review and teaching logic, shared by the app and the web demo.
- `src/app/`: the web demo (Next.js).

Status, decisions and roadmap: [PLAN.md](PLAN.md).

```bash
npm install
npm run dev
```

## Licence

Matewise is free software under the GNU General Public License v3.0 or later ([LICENSE](LICENSE)),
with one additional permission under section 7: the app may be linked with Google's Mobile Ads and
User Messaging Platform SDKs, which show its one ad a day ([LICENSE-EXCEPTION](LICENSE-EXCEPTION)).
Contributions are accepted under the same terms.

It ships the [Stockfish](https://github.com/official-stockfish/Stockfish) chess engine, which is
GPL-3 and keeps its own licence; the permission above doesn't cover it. Opening names and puzzles
come from Lichess's public-domain (CC0) data.
