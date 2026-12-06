# Kibitz — plan and status

Free, unlimited chess game review that turns into lessons. Players import games from Chess.com or
Lichess, review them with Stockfish running in their own browser, fix their mistakes on the spot,
and build a long-term profile that drives what they train.

Product plan with mock-ups: https://claude.ai/artifact/9pjGpCzKEBooqV7WKsQfjU

## Decisions so far

- **Wedge:** unlimited free review gets people in; the teaching loop after the review (fix it now →
  long-term profile → trap, endgame and opening schools) is what keeps them. Chess.com caps free
  reviews at 1 a day; Lichess and Chessigma already review for free, so review alone is not a moat.
- **Engine on the device:** Stockfish 19 lite, single-threaded WASM (`stockfish` npm package),
  copied to `public/engine/` on install. No cross-origin isolation needed. Review cost to us ≈ $0.
  GPL-3: the footer links to the engine source.
- **Web first.** Username import makes sharing unnecessary; the phone app with "Share → Kibitz"
  comes in weeks 11–15.
- **Look:** blue-slate board (#dfe6f2 / #7b93b8), ink blue #1a2747, coral for mistakes, green for
  best moves, Familjen Grotesk + Inter. Our own move labels; no Chess.com badges.
- **Name:** "Kibitz" is a working name. Trademark and domain check still to do.

## Phases

### Weeks 1–3 · Review and fix — in progress (v0.1 built 2026-12-06)

Done:
- [x] Next.js 16 app, Tailwind 4, chess.js, react-chessboard
- [x] Import by username: Chess.com public API (last 25 games), Lichess API; background refresh on open
- [x] Paste a PGN or a Lichess game link (Chess.com links can't be read without a username; the form says so)
- [x] Review on the device: Stockfish depth 14, MultiPV 2, progress bar
- [x] Move labels from win-% loss (Lichess curve): best / excellent / good / inaccuracy / mistake / blunder;
      walking into a forced mate is always a blunder
- [x] Accuracy per player (Lichess per-move formula, plain mean)
- [x] Plain-language explanations built from engine lines: walks into mate, missed mate, loses a piece
      (with the line up to the capture), missed a material win, otherwise the win-% drop + best reply
- [x] Review screen: board with best-move arrow and mistake highlight, eval bar, clickable eval graph,
      move list with labels, keyboard navigation, "which side were you?" when unknown
- [x] Fix it now: up to 6 worst moves, find a better move (best or within 3 win-% of it), hint after
      2 misses, "show me", summary, results saved per game
- [x] My progress: accuracy by month, accuracy and mistakes by phase with a headline weak spot,
      winning positions not converted, openings table, fix-it record

Still to do in this phase:
- [ ] Accounts + server copy of games (today everything is in localStorage, one browser only)
- [ ] Shareable review link (needs the server copy)
- [ ] Better explanations: language-model "why" from engine lines, cached per position (the one real cost)
- [ ] Weighted / harmonic accuracy like Lichess; "book" moves for the first plies
- [ ] Deploy: GitHub repo, Vercel project, per-PR previews with a smoke test
      (import a known public game → review page loads → engine finishes)
- [ ] Launch basics: real 404, robots/sitemap, OG image, favicons, privacy page

### Weeks 4–6 · Trap school
40 common traps, taught from both sides; reviews name traps you fell for or missed; short clips.

### Weeks 7–10 · Endgames and openings
25 endgames against the Lichess tablebase API; repertoire from your games on spaced repetition;
"you left your line here" in reviews.

### Weeks 11–15 · Long-term plan and mobile
Monthly report and weekly plan; iOS/Android app with a share extension.

## How to run

```bash
npm install        # also copies Stockfish into public/engine
npm run dev
```

`npm run typecheck`, `npm run lint`, `npm run build` must all pass before a merge.

## Known limits (v0.1)

- Games and progress live in one browser's localStorage; clearing site data loses them.
- Explanations are rule-based. They're accurate about material and mate, but generic for
  positional mistakes ("your winning chances drop from 46% to 32%").
- The lite engine at depth 14 is far stronger than any human, but it can disagree with
  full-strength Stockfish on close calls between "good" and "inaccuracy".
