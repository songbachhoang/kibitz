# Matewise (was Kibitz) — plan and status

Free, unlimited chess game review that turns into lessons. Players import games from Chess.com or
Lichess, review them with Stockfish running in their own browser, fix their mistakes on the spot,
and build a long-term profile that drives what they train.

Product plan with mock-ups: https://claude.ai/artifact/9pjGpCzKEBooqV7WKsQfjU
Native app plan, screens and style sample: https://claude.ai/artifact/4t523hxetx8Ypqs288cR66
Review redesign plan, before/after notes and wireframes: https://claude.ai/artifact/6qrnPccmZa2XtXHzwgjjH1

## 2027-01-01: the animation pass (Bach: "they were terrible before this version")

Every screen filmed on the iPhone simulator and measured frame by frame: one frame that changes much more than its
neighbours is a jump you see.

- [x] Next puzzle, Skip, next task, next moment: the new one fades in on the board that's already there (the whole board used
      to jump sideways and slide back)
- [x] The end of a lesson, "Now from memory", next reply and a finished review fade in instead of cutting
- [x] The answer panel slides over the page; on traps it used to cut the bottom half off the board before it arrived
- [x] The coach's bubble no longer blinks empty at each message; the page no longer bounces when you drag a piece up
- [x] Pieces take longer over longer moves; an unrelated position fades in instead of snapping; arrows fade
- [x] Free board: the engine's lines stay, dimmed, until the new ones are in (they blinked at every move), and nothing below is
      pushed down by the first move
- [x] A new review and the free board start the engine after the screen has slid in: it took every core and the slide was lost
- [x] A finished review: the accuracy rings fill and the marks on the graph pop in from left to right
- [x] The end of a run and "Ten more" fade both ways; after "Go on playing after all" or "Try again" the panel goes down first
      and the buttons come back after it
- [x] Drill: the list under the board glides when the coach says more or less, and keeps its place under the answer
- [x] Traps: the clip lies over the puzzle and fades away from it
- [x] New App Store pictures with the new look (`docs/app-store/`); they go up with 1.0.4
- [x] With Reduce Motion on (simulator): traps, clip, endgame panel and Try again, drill, workout and review all show everything
- [x] 1.0.4 (build 33) uploaded to TestFlight 2027-01-01 (PR #54, merged the same day) and submitted to the App Store with the new
      pictures the same night. It replaces 1.0.3, withdrawn before its review began; goes live by itself once approved
- [ ] Not checked: on a real phone, on Android; the end of a basics lesson and of a review run (same
      parts as the workout's end, which was filmed)

## 2026-12-31: the polish pass (Bach: "at the level where someone who does this for a living would be impressed"; merged 2026-12-31: #53)

Every screen rebuilt or redrawn on one set of parts, then looked at frame by frame on the iPhone simulator, criticised by
a fresh pair of eyes, and gone over again. References: Chess.com's review, Duolingo Chess.

- [x] **Our own board** (`mobile/components/board/`), instead of the library: own chess set (`scripts/make-pieces.mjs`), pieces
      that lift under the finger, slide, tip over at mate; ticks and crosses on the square; arrows step aside while you hold a piece
- [x] **Sounds** made for it (`scripts/make-sounds.mjs`), played by a small native module (`modules/board-sounds`); they follow the
      silent switch and can be turned off in Settings
- [x] **One stage** for everything you solve (`components/stage.tsx`): board edge to edge and always in the same place, the coach
      says the idea, the hint and what was wrong, the answer slides up with the way on under your thumb
- [x] Buttons and cards you press down; bars that move; one control for picking one of a few (`components/segmented.tsx`)
- [x] Review: the story of the game names the move that decided it, a graph you can tap, your own move shown as a red arrow
- [x] Bot games on the same stage: faces, captured pieces, who's ahead, the bot speaks
- [x] Beginners read moves in words everywhere it matters, and get four first openings instead of six
- [x] Lists show the real position of every lesson, trap, ending and game
- [x] Release build played through before upload: found and fixed the board jumping back to the start after an opening from memory
- [x] 1.0.3 (build 32) uploaded to TestFlight 2026-12-31; submitted 2027-01-01, then withdrawn for 1.0.4
- [ ] Not checked: the sounds by ear, haptics on a real phone, small phones, the new look on Android (its sound module compiles)
- [ ] Still weak: VoiceOver reads the board as one picture, so it can't be played without seeing it

## 2026-12-23: play a bot, both sides, Chess960 (approved by Bach, "Build it", with the green options; merged 2026-12-23: #30, #31, #32)

Plan with wireframes and three decisions: https://claude.ai/artifact/WVTPyhzYzc45oQC1gaVfM2

- [x] **Play a bot** (PR #30): a Play tab in the middle; eight bots from 400 to full Stockfish, the first one
      set from your rating; Undo, Hint, Resign; "Play it out" from opening lessons, review moments, puzzles, traps,
      endgames, concepts and the deck; finished games join Games and get the same review; unfinished ones wait in
      Play and on Home. Bot games never change your level
- [x] Bot strength is measured, not guessed: `npm run bot-match -- 400 800` plays them against each other
- [x] **Both sides** (PR #31, `mobile/app/board.tsx`): move either side with Stockfish live beside it, side lines, paste a PGN or FEN,
  save and review; also from All moves and from an answered moment. Side lines are kept in the game's PGN (`src/lib/tree.ts`)
- [x] TestFlight build 12 (bots) uploaded 2026-12-23. Checked on the iPhone simulator; not on Android
- [x] TestFlight build 13 (both sides) uploaded 2026-12-23
- [x] **Chess960** (PR #32): any of the 960 starting positions against a bot or both sides, review without opening
      names, and import from Chess.com and Lichess. The rules are `src/lib/chess960.ts`, checked against Stockfish's move
      counts for the starting positions; ordinary chess runs chess.js unchanged
- [x] TestFlight build 14 (Chess960) uploaded 2026-12-23. Checked on the iPhone simulator
- [x] **Checked on Android** 2026-12-23 (PR #33; Android 14 emulator, normal and small screen with larger text): reviews,
      bots, both sides, Chess960, lessons, a puzzle, an endgame, import from Chess.com and Lichess, reminders. Fixed: names under every tab, back closes questions, paste sheet clear of
      the clock and with its keyboard, buttons no longer read as disabled, reminder icon and categories, "iOS" in Settings, cut-off
      greeting. A 60-position review took about 10 s there. Still open: a real mid-range phone
- [x] TestFlight build 15 (the Android fixes; iPhone looks the same) uploaded 2026-12-23
- [x] TestFlight build 16 (backup and restore, PR #34, merged) uploaded 2026-12-23. Still open: a restore on a real iPhone and Android phone
- [x] TestFlight build 17 (sharing, PR #35) uploaded 2026-12-24; PR merged and the web page deployed the same day
- [x] TestFlight build 18 (links from www.livesoft.ca, PR #36) uploaded 2026-12-24
- Known: a phone that already has games only brings in Chess960 games newer than its last import
- Known: Stockfish's rating setting starts at 1320, so easier bots choose among its candidate moves; chess.js 1.4 has
  no Chess960 castling, so that part is ours

## 2026-12-23: opening lessons (approved by Bach, "build them all in parallel"; merged 2026-12-23: #29)

Plan with a playable Italian Game sample: https://claude.ai/artifact/T6o9Qh6xbHQENEQQ26BDNB

The drill tests memory, but nothing taught the moves first. Each of the 27 openings now has a lesson: build it
move by move with a reason, what happens next after each main reply, a famous game, then your own games with it.

- [x] Lessons in `src/lib/opening-lessons/` (one file each), checked by `npm run lessons` (Stockfish at depth 18:
      no taught move loses more than 5 win-% points, every "mistake" really is one; the famous game matches two
      published sources). `verified.json` records what was checked, and a test fails if a lesson changes after it
- [x] Lesson player (`mobile/components/lesson-line.tsx`, `lesson-game.tsx`): arrow and reason, then from memory.
      A miss from memory goes to the review deck
- [x] The opening's page is the lesson's home: steps, how often each reply is played, your games by reply and where
      you left the line, then plans, structures and traps. Just starting sees one reply first
- [x] In Today's 3, Start here ("A good start"), Home's pick-up card and Openings tile, and after a review
- [x] Nobody is asked for their level any more (Bach: "we are already detecting score"). First run asks only for the
      username; the median rating of the last 10 rapid or blitz games sets the level and moves it, with a 50-point
      margin at the cuts. No account: Just starting. Settings shows the rating behind it and can override it
- [x] TestFlight build 11 uploaded 2026-12-23. Checked on the iPhone simulator; not on Android
- [ ] Reply percentages come from the app's opening book (top players). Players' own level would need about 2 GB
      of a Lichess monthly file (CC0): needs Bach's OK

## 2026-12-21: a proper home, built from the jobs the app does (approved by Bach; merged 2026-12-23, PR #27)

Plan, jobs to be done and wireframes: https://claude.ai/artifact/NfsQYCA7mycitety727kDe

Bach: "Game review is one thing but I want a proper home page with the features we offer." The old
first tab was the games list, which served 1 of the 13 jobs and hid the deck, the pattern, the opening
trainer and the five schools. He said "Build it" with the recommended picks (4 tabs, any activity
keeps the streak, "Good evening" + level, the library tab stays Train).
- [x] Tabs: Home · Games · Train · You. Games is the old list (filters, sync, pull to refresh); its
      "new games" notification now opens it
- [x] **Today's 3** (`src/lib/today.ts`, tested; `mobile/lib/today-plan.ts`): three small tasks a day
      by level. Just starting: next Start here step, easy puzzles, a basic mate. Improving: mistakes
      due, newest unreviewed game, puzzles on your pattern, then a lesson or an endgame. Club: an
      opening exit first. Kept for the day once a task is under way; ticks itself when the thing
      happens; gold when all three are done
- [x] Home below it: latest games carousel, your pattern (Read / Practise), "Pick up where you left
      off" (last opened theme, easy set, endgame, trap or opening, from `mobile/lib/activity.ts`),
      every school as tiles, accuracy trend and the week of flames. Beginners get their path card;
      Club gets "Where you leave the book"
- [x] On TestFlight as build 9 (2026-12-21); Bach OK'd the merge of #23, #24 and #27 on 2026-12-23

## 2026-12-21: a game-like native look (merged 2026-12-23, PR #24)

Bach: "current design is very webapp like, I want something more game/native app like."
- [x] Dark "night board" theme, native tab bar, chunky buttons with haptics, day streak, accuracy
      rings, a You tab, result banners in every puzzle and drill
- [x] "What if" lines on key moments (`src/lib/scenarios.ts`): what your move led to, the better line,
      and the threat you missed, played out on the board

## 2026-12-20: notes that teach, and a review built around key moments (slice A merged 2026-12-23, PR #23)

Bach: the move notes are "super generic and not helping", and the review flow isn't good. Found on
the 4 sample games (20 flagged notes) and a live review in the simulator:
- notes describe where the better move's piece lands ("puts your queen on h4": 6 of 20), lead with
  the win-% drop the badge already shows (11 of 20), look one move ahead and count only material
  (losses under 2 pawns ignored; 17.c3 "you lose your pawn" when the pawn goes on to take a rook),
  never name the threat or what a move allowed (4…g6 misses the Légal mate the Trap school knows),
  and sometimes praise things that didn't change ("puts your rook on the open c-file")
- the review opens mid-game on the first mistake with the note below the fold, steps through every
  half-move, shows the better move as text only (no arrow, can't play the line), and the lesson is a
  separate screen with 2–3 screens of text before the first puzzle
- [x] Bach signed off 2026-12-20 on slice A, rules only ("Build slice A"); slice B waits for slice A.
- [x] **Slice A: notes that teach (merged 2026-12-23, PR #23)**
  - `src/lib/explain.ts` replaces the old `explainMove`: plays the line after the move and the
    engine's line out to their payoff (the first settled point that gets most of the way to the
    line's extreme within 8 plies, and holds to the end of it), and names what was lost or won
    ("you've given your rook for a knight", "it wins White's queen for a knight") with the moves
  - a third review pass searches each flagged move's position with the other side to move (at most
    12, first-pass depth and time): "Black was already threatening 17…hxg2. 17.c3 doesn't deal with it"
  - traps: a tempting capture that allows mate in one or two ("If you take the queen (5…Bxd1),
    6.Bxf7+ Ke7 7.Nd5 is mate"); the better move by what it changes: covers the squares the line
    needs, moves a forked piece, saves a piece, kicks a piece with tempo; positional reasons only at
    weight ≥ 2; otherwise "Stockfish prefers X (then …)". No win-% opener, no "puts your X on"
  - `MoveReview.problem` (the first part) for beginners and the web Fix session; `Review.threats`
    and `Review.notes` (version 2): older saved reviews get their notes rebuilt on open, no engine
  - the phone hides "Best was" on good moves; the lesson skips slips while still clearly winning
  - fixes in `positional.ts`: a rook already on a file isn't "put on" it; no mobility while in check
  - tests: `src/lib/explain.test.ts`; `npm run fixtures -- --threats` adds threat searches to the
    saved sample reviews without changing their evals; `scripts/print-notes.mts` writes
    `docs/notes-sample.md` (every note on 20 rated ≤1700 rapid games, beside its engine lines)
- [x] **Slice B: the review opens on what mattered (Bach: "Start slice B", 2026-12-23; branch
      `review-moments`, merged 2026-12-23: #28)**
  - summary (`mobile/app/game/[id]/index.tsx`): result, accuracy, the graph with the moments marked, the
    game in two lines, 2–4 moments (mistakes in order, then your best move), one Start button. All
    moves is one tap away (`moves.tsx`); the trap, opening and structure of the game are linked below
  - moments (`moments.tsx`, rules in `src/lib/moments.ts`): the position before your move, two hints
    (the first is shown from the start at Just starting), "Show me". A try the review didn't look at
    gets a quick check on the phone's Stockfish: a move that costs under 5% counts too, a wrong one
    shows the reply it runs into, and never names the answer. Then why: your move in red, the better
    one in green, the note, the habit, the lines to play out
  - ends on one habit; the mistakes go into the review deck. "Make it a lesson" and `lesson.tsx` are gone
  - opening a review now counts toward "your pattern"; Today's 3 asks you to replay its moments
  - "Try a sample game" opens a real review (nothing is kept from it); Engine check stays in Settings
  - lines played on the board no longer stop halfway through a trade

## 2026-12-06: going native

Bach doesn't want a web app: Kibitz becomes an iPhone + Android app first. The web version stays
live at https://kibitz-lac.vercel.app as a demo, with no new work (so the Vercel GitHub connection
below is parked, not pending). Decided:
- Expo + expo-router, components from **RN Reusables** (shadcn/ui for React Native, NativeWind) —
  Bach's pick over gluestack-ui and Tamagui.
- Stockfish 19 lite WASM in a hidden WebView first (same engine as the web); a native module only
  if the week-1 gate fails (85-ply review under 30 s on an iPhone and a mid-range Android).
- expo-sqlite for games (no 5 MB cap), direct Chess.com/Lichess API calls (no server), share-in via
  expo-share-intent. App in `mobile/`, sharing `src/lib`.
- Bach approved the native plan 2026-12-06; **week 1 (engine + board on phones) in progress**.

### Native week 1 · engine + board on phones

Done (2026-12-06):
- [x] `mobile/`: Expo SDK 56 + expo-router + NativeWind + RN Reusables (card, button, badge, progress)
- [x] UCI protocol split into `src/lib/uci.ts`, shared by the web worker and the phone's WebView
- [x] Stockfish 19 lite WASM in a hidden WebView (`mobile/engine/`): wasm sent in as base64, worker
      from a blob URL, crash → reload, timeouts reject instead of hanging
- [x] Skia board (react-native-chessboard): drag a piece, Back/Next, last-move highlight
- [x] Engine-check screen: full review of an 85-ply game, timed, accuracy + move card
- [x] **iPhone 17 simulator (iOS 26.5): 85 plies at depth 14 in 10.5 s (122 ms/position) — under
      the 30 s gate.** The simulator runs on the Mac's CPU, so this is an upper bound on speed.

Still to do before week 1 is closed:
- [x] Same check on a real iPhone: about 10 s on an iPhone 16 Pro Max (build 6, native engine, 2026-12-08)
- [ ] Same check on a mid-range Android. Emulator only so far (Pixel 6a image, 4 cores, on a busy
      Mac; 2026-12-08): native engine 33–56 s, loaded in 3.5–4.5 s (first launch, unpacking the
      network, included); the WebView engine it replaces took 136.6 s and loaded in 48.9 s. Same
      verdicts.
      The emulator is a slow stand-in: standalone Stockfish there runs at ~250k nodes/s on 3 threads,
      and half the time goes to JS between searches. A real phone is the actual test.

### 2026-12-07: market review → $0-backend roadmap (approved by Bach; engine work merged in PR #3)

Free unlimited review is no longer a moat: Chessigma already does it (Stockfish 17 in the browser,
Chess.com/Lichess import, Android app, ads + $3 Supporter tier). Kibitz wins on what comes after the
review, with **no backend at all**: fixed costs are only Apple $99/yr, Google $25 once, a domain.
Bach also asked for the strongest engine possible.

- [x] **Full-strength engine:** Stockfish 19 full NNUE (99 MB WASM) on the phone, sent to the WebView
      in 3 MB pieces; falls back to lite if it can't load. iPhone 17 simulator: loads in ~2 s, 85-ply
      review at depth 14 + second pass at 18 in **25.3 s** (lite alone was 10.5 s). Adds 99 MB to the
      app. Real phones will be slower: if they miss the gate, a native multi-threaded Stockfish
      module (as the Lichess app), or depth 12 for the first pass.
- [x] **Native Stockfish on iOS (PR #19, merged 2026-12-08):** on Bach's iPhone 16 Pro
      Max (TestFlight build 4) the WebView engine took minutes and then hit "engine timeout": iOS
      throttles a hidden WebView. Now Stockfish 19 (official `sf_19` source, same network) is
      compiled into the iOS app as an Expo module (`mobile/modules/stockfish-native`), started at
      launch and kept for the app's life; `mobile/engine/native-engine.native.tsx` (was `.ios.tsx`) replaces the
      WebView on iOS (Metro picks it, so the iOS app no longer carries the .wasm files) and
      `engine/session-mux.ts` keeps one review's leftover search out of the next. Source and network
      are fetched and SHA-256-checked on install (`scripts/fetch-stockfish.mjs`, git-ignored).
      iPhone Air simulator (iOS 27.2): network loads in 0.4 s; the 85-ply review takes **15.8 s on
      4 threads** (18.6 s on 13, 25.3 s on the old WebAssembly engine), same verdicts. Threads
      barely help a fixed-depth search (Mac, depth 14: 8.5 s on 1 thread, 6.9 s on 4 or 6), so they
      are capped at 4. Build 5 with it is on TestFlight; on Bach's iPhone the sample review took
      **about a minute** at full depth, so the phone now also caps each search's time
      (`mobile/lib/review-settings.ts`): depth 14 or 70 ms a move, then up to 12 critical positions
      at depth 18 or 250 ms, so an 85-ply game is about 10 s on any phone. Simulator at 80/300 ms:
      11.4 s, same verdicts as full depth; on a Mac at the same strength every blunder in the four
      sample games is still flagged and accuracy moves by a point at most. **Build 6 on Bach's iPhone
      16 Pro Max: about 10 s** (2026-12-08).
- [x] **The same native engine on Android** (2026-12-08, PR #22): the module builds Stockfish from the same
      fetched source with CMake for all four Android CPU types (NEON on arm64, SSE4.1 on x86_64,
      plain on 32-bit; libraries 16 KB-page aligned for Play), runs the UCI loop on its own thread
      through JNI, and copies the network out of the APK into the app's files on first launch
      (~100 MB more storage; the alternative is a Stockfish change to read it from the APK).
      `native-engine.native.tsx` now serves both apps, so neither ships the .wasm files; the
      fetch script runs on Linux too (EAS builds Android there). Emulator numbers under week 1.
      Known limit: the WebView engine fell back to the 1.8 MB lite network when memory was short;
      the native engine always loads the full one (~300 MB in use), so a 2 GB Android could close
      the app mid-review. Check on a low-end phone before deciding whether that needs a fallback.
- [ ] **Faster still: several positions at once.** One Stockfish per core, each on one thread, would
      cut a review to a few seconds, but each copy holds ~300 MB with its network loaded; the copies
      need to share one network first (a Stockfish C++ change).
- [x] **Great / Brilliant / Book labels:** only-move "Great" (MultiPV gap), sacrifice "Brilliant",
      "Book" from Lichess's CC0 opening list (also names the opening, skips engine time).
- [x] **Deeper second pass** on flagged moves only (depth 18, at most 24 positions), so labels on
      critical moves are sharper. Phone only; the web demo stays at depth 14.
- [x] **Rule-based tactic explanations, no cloud LLM:** hanging piece, fork, pin, skewer, back-rank
      mate (`src/lib/tactics.ts`); material is counted cautiously so a trade isn't called a win. Rewording them with Apple's
      on-device model was tried in slice 3 and not shipped (see the lesson slices below).
- [x] **Cache evals per position** on the phone (SQLite), so a re-review is instant (2026-12-08, see
      "your own games on the phone" below).
- [x] **No accounts, no server copy:** games re-import from Chess.com/Lichess; progress backs up as a
      file through the share sheet (iCloud Drive, Google Drive, a message) and is restored in Settings or
      on the first-run screen, on iPhone or Android (2026-12-23). Restoring joins the file with what's on
      the phone. Left out: engine evals, today's plan, unsaved Both sides moves, reminder permission.
- [ ] **Share without a server:** on-device image card + PGN; the whole game rides inside a link;
      only a static page and the app-link files are hosted.
      Plan with card samples: https://claude.ai/artifact/5SKCvdHoRKd5TSGevV5v82
  - [x] Link format (`src/lib/share-link.ts`, 2026-12-24): any game fits, a 43-move one is 134 characters.
        It sits after the "#", so whoever hosts the page never gets it.
  - [x] Share screen (2026-12-24): from a review or a solved moment. Two pictures, 1080×1350: "The move" (Bach's
        pick: your best move, or the end of the game when none stood out) and "Find the move" (a moment you've
        solved, as a question; never shows the answer). Also a link and the moves as a PGN. With "Show player
        names" off, the names, ratings and the game's address on its site go out nowhere.
  - [x] Opening a link in the app (2026-12-24): the game on a board, or the move to find, checked by the phone's
        own Stockfish. It joins your games only when saved, and a friend's game never counts in your numbers.
  - [x] Web page `/g` for friends without the app, the iPhone app-link file and a link preview image (2026-12-24).
        Live since 2026-12-24 (PR #35), now at https://www.livesoft.ca/matewise/g.
  - [x] Checked on the iPhone simulator, an Android 14 emulator and in the browser. With the page live, https links
        open build 17 on the iPhone simulator, app closed or already open. Not checked: a real phone.
  - [x] Links come from LiveSoft (Bach, 2026-12-24; live the same day, PR #36): `https://www.livesoft.ca/matewise/g#…`. LiveSoft keeps phone apps on
        www and browser games on game.livesoft.ca. This site moves under `/matewise` (`BASE_PATH`), livesoftca's
        `vercel.json` passes that folder on to it and holds the iPhone app-link file, and the old addresses forward.
        Checked live: every page, forwarding from both old addresses, and links opening build 18 on the iPhone simulator.
        Right after an install iOS needs up to a minute before links open the app; until then they open the web page.
        Games saved in a browser at the old address don't move; the app is not affected.
  - [ ] Android https links: need the Play signing key; until then the page's button opens the app.
- [x] **Retention without a server:** local scheduled reminders, background check for new games
      (2026-12-08, below), spaced repetition of your own mistakes and the bundled CC0 Lichess puzzles
      (lesson slice 2).
- [x] **Open source under GPL-3.0-or-later** (2026-12-08; settles the Stockfish store question, like
      the Lichess app): repo public, licence in `LICENSE`, a scan of all history found no secrets.
- [x] **Openings week, no login (2026-12-08):** Lichess's opening explorer now needs a login, so the
      theory ships in the app: a 147 KB opening book counted from the last 100 games of Lichess's
      top 50 blitz, rapid and classical players (14,127 games, CC0), on top of the named lines.
      Drill lines go on past their names; "Book" and "you left the book" count any well-played
      move (see "Deeper opening book" under slice 4b).
- [ ] **Deeper book as a paid pack (Bach's idea, 2026-12-08):** the free book stays small and
      selective; a much deeper one (e.g. a month of 2200+ rapid/classical Lichess games, ~150k
      games from a 31 GB CC0 dump) is bought in the app and then downloaded as a static file.
      Needs the in-app purchase first; `openings.ts` would merge the pack into the same table.
- **Waiting on Bach before store submission:** store category and age rating; the Google
  developer account for Play. Privacy policy and support pages are live at
  `https://matewise-app.vercel.app/privacy` and `/support` (2026-12-08). Full list in
  [docs/store-readiness.md](docs/store-readiness.md).

### 2026-12-08: levels, and a path for absolute beginners (plan approved by Bach; merged, PR #21)

Bach: the app fit a ~60th-percentile player; it should fit absolute beginners too. Plan, wireframes
and style sample: https://claude.ai/artifact/98LhrqzKEiwgFVFa8gdQ12
- [x] **Three levels:** Just starting, Improving (the app as it was), Club. Stored as new fields in
      `kibitz:account` (`level`, `levelAsked`, `levelHintFor`, `noAccount`); no key or table renamed.
      Shared model in `src/lib/levels.ts`.
- [x] **First launch** is two steps that move on by themselves: level (or "Not sure: use my
      rating"), then usernames or "I don't have an account yet". Without an account, Home is
      "Learn to play" with the Start here path.
- [x] **Existing installs** stay on Improving. Home offers a switch once when the median of the
      last 10 rapid/blitz games points elsewhere (Chess.com 600/1300, Lichess 1100/1700), otherwise
      a one-time "choose your level" card. Settings has the level switch.
- [x] **Start here path** (`src/lib/basics.ts`, progress in `kibitz:basics`): six units. How the
      pieces move ("take all the pawns", shortest route by BFS), check/mate/stalemate, castling and
      en passant, judged by the rules with no engine; then safety, basic mates and opening habits,
      which link to easy puzzles, concept pages, endgames and traps.
- [x] **Easy puzzles:** 120 Lichess puzzles (CC0) rated 400–900 in three sets (mate in one, take
      the free piece, mate in two), in `src/lib/easy-puzzles.generated.json`. Regenerate with
      `npm run easy-puzzles` (Hugging Face datasets-server filter API over `Lichess/chess-puzzles`).
- [x] **Training, library order and tags** follow the level; every concept, endgame and trap is
      tagged Basics, Improving or Club.
- [x] **Beginner reviews in plain words** (first version; redone 2026-12-26, below): at most two turning points, moves spelled out ("knight takes on f7"), standing in words instead of ±, no engine
      lines or plans, and a habit as the takeaway. "Your pattern" still reads every slip.
- [x] Checked on the iOS simulator: both first-launch steps, Learn to play, a rook lesson, the
      stalemate lesson (quiz, the stalemate trap move, the mate), an easy puzzle, Training at
      Just starting and Club, Settings switch, library tags.
- [x] **A beginner's game review, seen on real games** (merged 2026-12-26, PR #41): 18 games by six
      players rated 226–498 showed notes that were still engine lines ("After 17…Qf6 18.Qe2 Nd3…, you lose your rook"),
      "Stockfish prefers…", percentages, and the same takeaway for every game. Now `src/lib/plain.ts` writes every
      beginner note from the same saved engine lines: what was taken and why it could be ("Your knight wasn't safe on
      d6: their bishop can take it"), what a double attack hits, mates missed and allowed, and what was free to take.
      Used on the overview, the moments, wrong tries, All moves and the Training cards. The two mistakes shown
      are the ones that cost the most, counting plain ones (a hanging piece) over quiet ones. Nine habits instead of
      one, tied to the move it came from, with matching puzzles. For every level: the hint "before you capture" no longer
      shows for a move that wasn't a capture. Played through on the iPhone simulator with a real 498-rated player's
      game; not on a real phone or Android. TestFlight build 24 (2026-12-26)
- [x] **Stars for the piece lessons** (merged 2026-12-24, PR #37): the
      "take all the pawns" lessons (rook, bishop, queen, king, knight, pawn) count your moves against the shortest way:
      3 stars for the shortest, 2 for one or two more, 1 for getting there. "Show me" counts as a move. The unit list shows
      your best; lessons finished before this show three empty stars. Kept as `moves` in `kibitz:basics`, which backups
      already carried. A solved task now scrolls to its next button. Checked on two iPhone simulators; not on Android.

### 2026-12-08: store readiness (merged 2026-12-08, PR #9; everything short of Bach's decisions)

Checklist, rename steps, listing draft and screenshot list: [docs/store-readiness.md](docs/store-readiness.md).
- [x] **Name: Matewise** (Bach, 2026-12-08). The screens use `APP_NAME` from `mobile/lib/brand.ts`.
      Since the rename (2026-12-08) `app.json` (name, slug, scheme, bundle id, package) and the
      web strings say Matewise too; the doc's "Renaming" section lists what changed
- [x] `mobile/eas.json` (development / preview / production; build numbers kept by EAS)
- [x] iOS: privacy manifest with the pods' required-reason APIs, `ITSAppUsesNonExemptEncryption`
      false, no usage strings (no permissions asked), iPhone only until iPad is checked
- [x] Android: unused default permissions blocked (overlay, external storage)
- [x] About screen with the Stockfish GPL-3 credit and source link
- [x] Release build (JS bundled, no Metro) checked on the iOS simulator
- [x] `npx expo lint` works in `mobile/` (Expo flat config)
- [x] **On TestFlight (2026-12-08):** build 1.0.0 (1) uploaded under Cognito's Apple team, app
      "Matewise: Chess Review" (6844407951), internal group "Matewise internal" with Bach; recipe in
      the doc's "TestFlight upload"
- [x] **iOS 27 launch crash fixed (2026-12-08):** build 3 crashed at launch on iOS 27 (Bach's
      iPhone): apps built with the iOS 27 SDK must adopt the UIScene life cycle. Expo only does
      this from SDK 58, so `mobile/plugins/with-scene-lifecycle.js` backports it (scene manifest,
      `SceneDelegate.swift`, no window in `AppDelegate`). Checked on the iOS 27.2 simulator: the old
      build dies with SIGTRAP; the new one launches, survives background/foreground, and deep links open the right screen both warm and from a cold start. Build 4
      carries it: on TestFlight 2026-12-08 (PR #16), confirmed launching on Bach's iPhone (iOS 27.0). **Remove the plugin when upgrading to SDK 58+** (its prebuild throws to remind you).
- [x] App Store 1.0.0 (build 18): submitted 2026-12-24, **approved and live 2026-12-26** (`docs/app-store/listing.md`): https://apps.apple.com/app/id6844407951
- [x] **25 endgames** (merged 2026-12-26): ten new ones, two rooks, two bishops, triangulation, the trébuchet, Réti's king walk, the
      protected passed pawn, the short side, Vancura, queen against a bishop pawn, opposite-coloured bishops. `npm run endgames`
      plays all 25 out with Stockfish and looks 24 of them up in Lichess's endgame tables (the breakthrough has eight pieces, one too
      many). Lessons from your games link to six of the new ones. Two endgames have their own win line, because Stockfish can score a
      sure two-bishop win at +2.3. The next endgame suggested follows your level. PR #40, merged;
      TestFlight build 23 uploaded the same day
- [x] App Store 1.0.1 (build 22): lesson stars, Lichess accuracy, 40 traps. Submitted 2026-12-26, **live 2026-12-27**.
- [x] App Store 1.0.2 (build 31): everything merged since build 22 (PRs #40 to #52). Submitted 2026-12-27, **live 2026-12-28**.
- [ ] App Store 1.0.4 (build 33): the polish pass (#53), the animation pass (#54) and new pictures. **Submitted for review 2027-01-01** in place of 1.0.3, goes live by itself once approved.
- [ ] The five store pictures still show the old look and board. They can only change with the next version.
- [x] LiveSoft apps page links to the App Store (live 2026-12-26, ontariostartupstudio/livesoftca#76)
      Apple may ask for a screen recording from a real iPhone, as for other new apps on this account: only Bach can record it.
- [ ] Waiting on Bach: `matewise.app` was registered on 2026-12-23, not needed now that links use LiveSoft; wider trademark
      check, Google + Expo accounts
- [x] Icon, splash and Play feature graphic (2026-12-08): board corner with king, queen, rook and
      knight; all images from
      `docs/brand/make-icons.mjs`; build 1.0.0 (2) carries it to TestFlight; build 3 adds the source link; build 4 the privacy and support links
- [x] Rename to Matewise (2026-12-08): `app.json` name/slug/scheme, bundle id `app.matewise.ios`,
      package `app.matewise.android`, screens, web demo and READMEs; storage keys unchanged. The ids
      can still change until the first store upload. Repo and Vercel project renames are separate.
- [x] The home screen was still the week-1 engine check; replaced by the games list, then the current Home

### 2026-12-08: your own games on the phone (merged 2026-12-08, PR #11; home and onboarding approved by Bach)

- [x] **Import on the phone:** Chess.com and Lichess usernames, checked with the site when typed (and
      saved as the site spells them), kept on the phone and sent only to that site in the API call.
      The import code moved from the web's API route to `src/lib/importers.ts`, shared by both: one
      request at a time per site, a 429 pauses that site for a minute, and the new-games check asks
      only for games after the newest one on the phone. Tests run on recorded API responses
      (`src/lib/__fixtures__/chesscom-*.json`, `lichess-games.ndjson`), no live calls.
- [x] **Home = Your games** (`mobile/app/index.tsx`): first launch asks for the usernames; then your
      last 25 games per site, newest first, with your result and accuracy once reviewed, a Training
      card with the cards due, and a site filter when both names are set. Engine check moved to
      `/engine-check` (home footer in dev builds, Settings, "Try a sample game").
- [x] **Game screen** (`mobile/app/game/[id].tsx`): reviewed on the phone's Stockfish when opened
      (depth 14 + 18 on flagged moves), saved in SQLite (`mobile/lib/db.ts`, `my-games.ts`), your
      accuracy against theirs, the board, and "Make it a lesson", which now opens on **your** side
      (from the username) instead of the side that lost.
- [x] **Eval cache:** every position's eval in SQLite, keyed by position (move counters ignored),
      engine network (full / lite) and depth; a lookup takes the shallowest eval at least as deep as
      asked. A review stopped halfway resumes from the cache. Oldest dropped past 100k positions
      (~20 MB).
- [x] **Due-card reminders** (`src/lib/reminders.ts`): at most one a morning (9:00 local), on the
      days cards fall due, a week ahead, redone whenever the deck changes. Permission is asked from a
      "Get a nudge when they're due?" card on the home screen once your first lesson has added cards,
      never at launch.
- [x] **New-games check in the background** (expo-background-task, at least 6 h apart, when iOS
      allows) → "N new games ready". Games are reviewed when opened, not in the background: iOS gives
      a background task ~30 s with no guarantee, and a full-strength review takes about that long.
- [x] Settings sheet: usernames, both notification switches, positions cached, Engine check.
- Checked in the iOS simulator (iPhone Air) with public accounts (Hikaru on Chess.com,
  DrNykterstein on Lichess): onboarding and inline "no such player" errors, import with the right
  side and result, a review on open (82 positions in 46.5 s), the same review again from the cache
  in 2.5 s, the board turned round when you played Black, a lesson opening on Black with its card in the deck, the reminder prompt asking for
  permission only when tapped, a 9:00 reminder scheduled for the day the card falls due, and that
  reminder showing on the home screen (fired early by a temporary test trigger, since removed).
- Still to do:
  - a real-device check of the background task (the simulator can only trigger it by hand);
  - opening the app from a tapped notification on iPhone (simulator lock-screen taps didn't register; works on Android);
  - the background check for new games on Android: registered there, but not yet seen finding a game;
  - typing in the username boxes lags while the engine loads at launch;
  - the tab bar from the native plan comes with a phone Progress screen.
  - share-in: built 2026-12-26, see Weeks 11–15.
- Dev note: React Native 0.85 is prebuilt, so `RCT_METRO_PORT` is ignored. To load the bundle from
  another Metro port in the simulator, run
  `xcrun simctl spawn <device> defaults write app.matewise.ios RCT_jsLocation "localhost:<port>"`.

### 2026-12-07: every game becomes a lesson (approved by Bach)

The difference from Chess.com's Game Review: instead of a comment on every move, a coach-style lesson
per game — the story by phase, the 2–3 moments that decided it replayed as "find the move", and one
takeaway — unlimited and free because it's built from the review already on the phone. Rule: a
reason is only shown when the position clearly backs it; on-device AI may only reword checked facts.

- [x] **Slice 1 (merged 2026-12-07, PR #4):**
  - positional detectors (`src/lib/positional.ts`): king shield and open files near the king,
    castling, isolated / doubled / passed pawns, knight and bishop outposts, rooks on open files,
    bishop pair, development, mobility, king activity in the endgame; quiet mistakes now say why the
    engine's move is better in those terms ("Qxg4 was better: it keeps the pawns in front of your king")
  - every inaccuracy, mistake and blunder gets a lesson theme (loose piece, fork, pin, back rank,
    king safety, pawns, activity, development, prophylaxis…)
  - lesson builder (`src/lib/lesson.ts`): story chapters with chess-book eval symbols (=, ±, −+),
    turning points chosen by how much they changed the game, best moments for clean games, one
    takeaway with its principle
  - phone screen `mobile/app/lesson.tsx`: steps story → puzzles on the board (hint after 2 misses,
    "show the answer", the game move is called out) → takeaway with results
  - tests: `npm test` (vitest) on detector positions and four reviewed games
    (`npm run fixtures` re-makes them with Stockfish 19 in Node)
- [x] **Slice 2 (merged 2026-12-07, PR #5):**
  - concept library (`src/lib/concepts.ts`, 31 explainers in 6 groups: tactics, king safety, pawns,
    pieces, endgames, habits), each with "how to spot it" and an example: a hand-made position
    (checked by the detectors in tests) or a real puzzle to try. Every lesson theme links to one.
  - practice puzzles: 560 from the Lichess puzzle database (CC0), 40 per lesson theme, rated
    900–1900, at most three moves to find, no underpromotions (the board always queens). Made by
    `npm run puzzles` (`scripts/make-puzzles.mts`, reads Hugging Face's copy of the database),
    bundled as `src/lib/puzzles.generated.json` (~80 KB); progress per theme is kept on the phone
  - review deck (`src/lib/srs.ts`): every mistake you replay in a lesson becomes a card; a Leitner
    schedule (1, 3, 7, 16, 35, 90 days, local days) moves it up when you find it first try and back to
    tomorrow when you didn't. "Review early" plays the next ones.
  - "your pattern" (`src/lib/pattern.ts`): after 3 lesson games, the theme that cost the most winning
    chances across your last 10, if it shows up in at least 2 of them
  - phone: Training screen (pattern, deck, 14 themes, concept library), review, practice and
    concept screens, one shared puzzle board (`mobile/components/puzzle-board.tsx`); storage is
    expo-sqlite key-value (`mobile/lib/store.ts`), nothing leaves the phone. Engine check now has 4
    sample games so lessons and the pattern can be tried without imports.
  - checked in the iOS simulator: lesson → deck → early review, practice progress, concept pages,
    the pattern after 3 games. Known gaps: the concept example is also practice puzzle #1; reviewing
    early moves a card up like an on-time review.
- [x] **Slice 3 (merged 2026-12-08, PR #6):** plans for common openings and pawn structures
  - openings (`src/lib/opening-plans.ts`): the idea and both sides' plans for 26 common openings,
    matched from the Lichess opening name (longest name that fits, so the Moscow Variation gets the
    Sicilian's plans)
  - pawn structures (`src/lib/structures.ts`): 10 structures detected from the pawns alone (isolated
    queen's pawn, hanging pawns, Carlsbad, hedgehog, Maroczy bind, Open Sicilian, French and King's
    Indian chains, stonewall, open centre), each with plans for the side that has it and against it;
    a lesson names the one that held longest between the book moves and the endgame, from which
    move, and whose it was
  - phone: a "plans in this game" card on the lesson's story step, and an Openings and pawn
    structures library from Training (opening page with the main-line position, structure page with
    an example board and the openings it comes from)
  - checked in the iOS simulator: plan card on a Sicilian game, library, opening and structure
    pages. None of the 4 sample games keeps a named structure, so the structure half of the card is
    covered by unit tests (QGD Exchange, Panov, Najdorf, Maroczy, French, KID, Dutch lines), not seen
    on screen yet.
- [x] **Slice 4a (merged 2026-12-08, PR #8): endgame school**
  - 15 endgames, 25 since 2026-12-26 (`src/lib/endgames.ts`) in four groups: basic mates (K+Q, K+R), pawn endings
    (opposition, key squares, holding K+P, rule of the square, rook-pawn draw, outside passed pawn,
    breakthrough), rook endings (Lucena, Philidor, rook behind the passed pawn), queens and bishops
    (wrong bishop, queen v pawn on the seventh, queen v rook pawn). Each has its idea in plain words,
    a key position with the squares that matter, and a goal: win (mate, or a won queen ending) or hold
  - play it out against Stockfish on the phone: after each of your moves the engine scores the
    position at depth 16 and plays its best reply. Success and failure come from the rules (mate,
    stalemate, repetition, fifty moves, bare material) and the engine's score: **±2.5 pawns** splits
    win / draw / loss, because Stockfish puts these endgames' wins at +3.9 or more and their draws
    within ±1.1; a score that ends the game is searched again at depth 22 before it counts. A
    defence is held after a drawn result, no pawns left with a drawn score, or 15 moves still drawn.
    Hint (the engine's piece to move), take back after a failure, start again; results on the phone
    (`kibitz:endgames`)
  - `npm run endgames` (`scripts/check-endgames.mts`, Stockfish 19 in Node, judged as on the phone):
    every start is won or drawn as its goal says at depth 22, best play on both sides ends in success,
    and the 12 that have a tempting mistake fail after it (Lucena, outside passer and K+R mate have
    no single losing first move worth teaching). Unit tests cover legality and the judging
  - a lesson's endgame turning point links to the matching endgame, only on an exact material
    pattern (K+P v K, R+P v R, rook ending with one passed pawn, wrong bishop, queen v pawn…)
  - phone: Endgame school from Training (list with progress), endgame page (idea, key position,
    goal), play screen
  - checked in the iOS simulator (iPhone 17, Debug build on Metro): The opposition won (queened on
    move 5, "mate in 10"), its mistake e6 failed at once ("the engine now sees a draw") and Take back
    restored the position; The rule of the square held as Black (king took the pawn on move 4);
    the list showed 1/15 and "Won ✓" afterwards. Screenshots are on PR #8. Known: the board
    library's promotion picker opens at the very top of the screen, under the status bar
- [x] **Slice 4b (merged 2026-12-08, PR #10):** opening trainer
  - drill lines (`src/lib/opening-lines.generated.json`, made by `npm run opening-lines -- <folder of a.tsv … e.tsv>` from
    Lichess's CC0 opening list, `scripts/build-opening-lines.mjs`): 86 named variations for the 27
    library openings, 11–20 plies each. We only pick the names; the moves come from the list, and
    tests check every line is legal, book all the way and named for its opening. Since the deeper
    book below, lines go on past their names (up to 30 plies).
  - drill (`mobile/app/drill/[id].tsx`): pick a side, play its moves from memory while the board
    answers; a wrong move is named ("Bb5 is book too, but not this line" / "h3 leaves the book"),
    shown on the board, and you play the right one to go on. A run with no wrong move marks the line
    learned for that side.
  - your exits (`src/lib/opening-trainer.ts`): lesson summaries now keep the book moves, the opening
    name and the first move out of the book. The trainer lists where *you* left the book ("you left
    the book at move 3 in 2 games"), grouped by position; games where the opponent left first, or
    where the named line simply ended, don't count. Tap one to find a book move there (any book move
    counts) and play on along the main line. "Main" = the move of the first drill line through the
    position, else the one most named lines go through, else the most played. Games from a set-up
    position are skipped. (Was a known limit until the deeper book below: "book" was only what lay
    on a named line, so 3…Nd7 against the Moscow Variation counted as leaving the book.)
  - **Deeper opening book (2026-12-08):** `npm run top-games -- <out.pgn>` fetches the last 100
    rated blitz/rapid/classical games of Lichess's top 50 players per speed (~1 h, no login, CC0);
    `npm run opening-book -- <out.pgn>` counts the first 32 plies and keeps a move as book when at
    least 3 games and 2 different players played it and it was at least 5% of the games from that
    position. Result: 6,328 book positions in `src/lib/opening-book.generated.json` (147 KB), each
    with how many games reached it, plus the move played most from each (4,930). Then
    `npm run opening-lines` carries each drill line on along that most-played move while the book
    has one: 23 of the 86 lines got longer (e.g. the Najdorf English Attack to move 14, the
    Closed Ruy Lopez through the Chigorin to move 13, the Caro-Kann Classical to move 14); the
    average line is 16 plies. Most lines stay where their name ends, because top online players
    rarely follow them that far; that is the paid pack's job. Book moves are ranked by games
    played. A line counts as learned only after a clean run through its current length (runs
    saved before it grew covered just the named part). A lesson summary saved with the old book whose "first move out" is book now is
    skipped, since where it really left is past what it kept.
  - **Deck decision:** drill mistakes go into the same review deck as lesson mistakes, labelled
    "Opening drill · <line>" and asking for the book move. One deck keeps one daily habit and one
    due count, and the task is the same (find the move in this position, Leitner schedule). Only
    moves that leave the book make a card (another book move is a different line, not a mistake);
    missing a position again sends its card back to tomorrow.
  - entry: "Practise this opening" on each opening page, "Opening trainer" on Training.
- [x] **Slice 4c (merged 2026-12-08, PR #7):** trap school
  - 19 well-known opening traps (`src/lib/traps.ts`): the opening, the moves into it, the bait (the
    natural-looking mistake), the punish to find on the shared puzzle board, the "full trap" line when
    the victim carries on, and how not to fall for it as the victim
  - every line checked with Stockfish 19 at depth 20 by `npm run traps` (`scripts/check-traps.mts`):
    legal; the mistake costs the victim at least 20 win-% points and leaves the trapper at 75%+; each
    punishing move is the engine's choice with no equally good second move (the board would reject
    it); each reply is the engine's best defence; the "better move instead" holds. Results go to
    `src/lib/traps.verified.json`, and the tests fail if a line changes without a new check.
  - dropped after the engine check: Mortimer (only about −2 after the punish), Tarrasch trap in the Ruy
    Lopez (+1.2), Würzburger (the engine says 8…Nxh1 is fine), Monticelli (my line had 9…Nxc3 as the
    mistake; it's Black's best move), Philidor …Be7 (+2.8, 74%), and the 4.Nxe5 version of the
    Blackburne Shilling (−0.7: the trap is 5.Nxf7). Rubinstein trap left out: couldn't state its line
    exactly.
  - lessons: a game whose moves reach a trap's position and play its mistake (any move order) gets an
    "Opening trap" card on the story step: "You fell into the Légal trap at move 5 with 5…Bxd1, and
    6.Bxf7+ punished it" / "You sprang…" / "…but you missed 6.Bxf7+", linking to the trap. The Légal
    and Blackburne samples trigger it; the Hikaru and club games trigger nothing.
  - phone: Trap school from Training (grouped by first move, punished count), a trap page (moves,
    bait, find-the-move, engine score before and after the mistake, how not to fall for it), "Traps in
    this opening" on 10 of the 26 opening pages; progress kept on the phone (`kibitz:traps`)
  - checked in the iOS simulator (iPhone 17, Debug build on Metro): the Légal trap played through
    on the board (Bxf7+ Ke7 Nd5#, "Found first try"), the list then showed 1/19 and "✓ punished", and
    the Philidor page's trap link opened it. Screenshots are on PR #7
- [ ] **On-device rewording — tried, not shipped.** Branch `reword-experiment` has a working Expo
      module on Apple Foundation Models, a fact check (`src/lib/reword.ts`: same moves with their ?/!
      marks, numbers, pieces, results, no "I"/"we", no filler) and `scripts/reword-eval/run.sh`,
      which runs the model on the sample games' 27 notes. On macOS 27.2's model: 12 rewrites pass
      the check and 2 of those still change the meaning ("you're setting up a quick mate" for a move
      that lets the opponent mate you); stricter instructions make it echo the note unchanged. That
      breaks "on-device AI may only reword checked facts", so it stays off until a newer model passes
      the eval with no meaning changes. The iOS 26.5 simulator can't generate on a macOS 27 host
      (`promptTemplateNotFound`); test on a device or a matching simulator. Gemini Nano (Android) not
      started.

## Decisions so far

- **Wedge:** unlimited free review gets people in; the teaching loop after the review (fix it now →
  long-term profile → trap, endgame and opening schools) is what keeps them. Chess.com caps free
  reviews at 1 a day; Lichess and Chessigma already review for free, so review alone is not a moat.
- **Engine on the device:** Stockfish 19 lite, single-threaded WASM (`stockfish` npm package),
  copied to `public/engine/` on install (web). The iOS app compiles official Stockfish 19 in
  natively (2026-12-08), and so does Android (same module, CMake + JNI); the WASM build is web-only. No cross-origin isolation needed. Review cost to us ≈ $0.
  GPL-3: the footer links to the engine source.
- **Web first.** Username import makes sharing unnecessary; the phone app with "Share → Kibitz"
  comes in weeks 11–15.
- **Look:** Untitled UI React (open-source, MIT; React Aria underneath), copied into
  `src/components/base` with its CLI, Inter type. Chosen 2026-12-06 after the first hand-rolled
  look read as "AI-made". Board stays blue-slate (#dfe6f2 / #7b93b8). Our own move labels as
  Untitled badges; no Chess.com badges. Build new screens from Untitled components and tokens
  (`bg-primary`, `text-tertiary`, `ring-secondary`…), not one-off colours.
- **Name:** Matewise (chosen 2026-12-08; "Kibitz" was the working name). `matewise.app` to
  register; trademark check still to do.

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
- [x] Whole app restyled in Untitled UI React (games, review, Fix it now, progress; mobile to 375px)
- [x] Code review fixes: engine load errors and a 20s start timeout surface a message; a full
      browser storage shows a warning instead of silently dropping reviews (saved reviews drop
      engine lines, ~35 KB a game); a side with no moves gets no accuracy instead of 0%; Chess.com
      ids include live/daily; a pasted PGN of an imported game merges instead of duplicating;
      underpromotions solvable in Fix it; one change event per background refresh

Still to do in this phase:
- [ ] ~~Accounts + server copy of games~~ dropped 2026-12-07 (no backend; file backup instead)
- [ ] ~~Shareable review link (needs the server copy)~~ → share card + deep link, no server
- [ ] ~~Language-model explanations~~ → rule-based tactic explanations (see the $0 roadmap above)
- [x] **Accuracy counted the way Lichess does** (merged 2026-12-24, PR #38; TestFlight build 20 and the web demo the same day): halfway between a mean weighted by how much the game was swinging and a harmonic mean, so one blunder
      costs a lot. Same number as Lichess for both sides in 15 analysed games (`accuracy.test.ts`; scores only, no
      names). Numbers drop, most in games with blunders (a sample club game went from 87/89 to 44/51), so the ring turns
      green from 80 and gold from 60. Book moves and the engine's own move count as 100. Saved reviews are counted
      again at launch and after a restore, without the engine (60 long ones: 1.2 s on the simulator); the web does it
      on reading. Book moves for the first plies came earlier. Not checked on Android or a real phone.
- [x] Deploy: private repo songbachhoang/kibitz, Vercel project `kibitz` (team `on-startup-studio` since
      2026-12-14; pass `--scope on-startup-studio`, the CLI's default team is still `oss-free`), live at
      https://kibitz-lac.vercel.app (first deploy 2026-12-06 from the CLI)
- [ ] (parked: web is demo-only) Connect the Vercel GitHub app to the repo (needs the repo added to the app's access list on
      GitHub), so every PR gets a preview; then a CI smoke test against the preview
      (import a known public game → review page loads → engine finishes)
- [ ] Launch basics: real 404, robots/sitemap, OG image, favicons, privacy page

### Weeks 4–6 · Trap school
40 common traps, taught from both sides; reviews name traps you fell for or missed; short clips.
(Native slice 4c ships the first 19, engine-checked; see the lesson slices above.)
- [x] **All 40 traps in** (merged 2026-12-25, PR #39; TestFlight build 21): 21 new ones, every line checked with Stockfish 19 at
      depth 20. "Traps in this opening" now shows on 13 opening pages (was 10).
      Greco's mate (Owen Defense) left out: it passed one engine run and failed the next. Also tried and dropped, all
      too small a mistake by the engine's count: Fried Liver (+1.3), Greco's Italian line (+1.4), 4.Ng5 Nxe4 (+1.5), Damiano
      (Black is already lost before it), Opera game (same), Danish, the h3/Bh5 Légal, Dragon ...Na5. A new test plays
      out every numbered move in the explanations, so "11.Bxf7 is mate" can't ship when it's move 10.
- [x] **Short clips of traps** (merged 2026-12-26, PR #43; TestFlight build 26; videos live at
      https://www.livesoft.ca/matewise/clips/<trap id>.mp4, all 40 checked against `public/clips`.
      Plan: https://claude.ai/artifact/VqjyaPdVBnuff1CHV63jf2). A changed clip needs `npm run clips` and a web deploy.
      - Watch in the app: the trap page's own board plays the lead-in and stops at the mistake, then the puzzle as now;
        after the answer, the whole trap plays through. No video in the app.
      - Share clip: 40 vertical videos (1080x1920, no sound, 11 to 21 s) made ahead on the Mac and hosted on the web site.
        `npm run clips` makes them (`scripts/make-trap-clips.mts`, about 40 s, 13 MB in all) into `public/clips`; a test
        fails when a trap or its words change and its video wasn't made again.
      - Two hand-written lines per trap (`src/lib/trap-clips.ts`). All words sit above the board, clear of where guides
        put the buttons of Reels, Shorts and TikTok; not yet looked at inside those apps.
      - To check on a real phone: "Save Video" in the share sheet. The iPhone simulator offers Save to Files, but no
        Save Video (nor Save Image for our pictures).

### Weeks 7–10 · Endgames and openings
25 endgames against the Lichess tablebase API; repertoire from your games on spaced repetition;
"you left your line here" in reviews.

- [x] **Your openings** (approved by Bach 2026-12-27, "Yes, build it"; merged 2026-12-27, PR #45. Plan with samples:
      https://claude.ai/artifact/L4JAGD84ci3xERMEvRkmrX). Your lines come from your own games; the page leads with the
      opening mistake you repeat, then practice against the replies you really meet, then a note in reviews.
      - Bach's picks: it takes the Opening trainer's place on Train (the long lines stay one tap further in), and you
        choose the new move yourself, with "Keep" to stop hearing about it.
      - Tried on 43 public players rated 130 to 2065, up to 200 games each: 35 repeat a costly opening move 3+ times
        (median two such moves). Only about 1 game in 20 leaves the player's usual line, and that move can be as good.
      - Rules (`src/lib/lines.ts`): a mistake is a move played 3+ times that loses 7+ points of winning chance on a
        second, deeper look; the earliest one first, as later ones often come from it; results are shown, never blamed.
        The move to change to is one you've played, else the book's, else Stockfish's, and never one that gives up
        material while something safe is as good (a master's gambit is no help at 400).
      - The phone reads up to 200 games of the last three months from the sites once a week, and checks the moves you
        repeat while Home, Train or the page itself is open. On Home only once a game has been reviewed on the phone,
        as Stockfish needs about 300 MB.

### Weeks 11–15 · Long-term plan and mobile
Monthly report and weekly plan; iOS/Android app with a share extension.

- [x] **Monthly report and weekly plan** (built 2026-12-26, build 25; the plan and samples:
      https://claude.ai/artifact/XKXzGqBFji3cqJjNBsnraR). Bach chose five swipes, and the week on Home under Today's 3.
      - Report (`src/lib/report.ts`, `/month/2026-12`): how it went, what cost you most, your move of the month,
        your openings, the plan for next month. Gold card on Home from the 1st to the 7th until opened; past months
        on the You tab. Fewer than 5 games gets one swipe. Any swipe can be shared as a picture, with no names.
      - It says only what the numbers carry. From two real players' months (48 games reviewed): accuracy over 12
        games has to move 10 to 13 points to be more than luck, else "about the same"; openings are counted by the
        moves played, not by the site's opening names; the costliest theme needs 5 reviewed games, and the page
        offers to review the missing ones there and then.
      - The month's games come fresh from Chess.com and Lichess (the phone only has the ones it fetched). A list
        fetched on the 1st is fetched once more a day later, as the sites' lists can lag.
      - Week (`src/lib/week.ts`): one focus and four goals sized from last week's, new every Monday. Today's 3 puts
        what's behind first. It's in the backup file.
      - "Your December is ready" at 9:00 on the 1st, only for people with reminders on.
      - Not seen yet: the notification arriving on a real phone (first chance 1 January 2027), and Android.
- [x] **Share a game into Matewise** (merged 2026-12-27, PR #44; TestFlight build 27). Matewise is in the share
      sheet for links and text, with `expo-sharing`'s share extension rather than expo-share-intent.
      - Reads (`src/lib/incoming.ts`): a Chess.com or Lichess link, a PGN, a position (FEN), our own links. Your own
        game goes straight to its review; anyone else's opens on the board first, to save or review.
      - Chess.com has no public address for a single game, only a player's months. The app looks through yours and
        any player the message names (by halving, 12 requests at most in the live check), then asks "Who played
        this game?".
      - A PGN from Chess.com has a different id from the imported game. The next sync matches the two, so there's
        one copy. A game against a bot only comes as a PGN.
      - Checked in the iPhone simulator, from Safari's share sheet and by handing the app the same data.
      - Checked on the Android 14 emulator 2026-12-27: links, PGN, position, friend links, the username question and a
        review, handed over as Android apps do.
      - iPhone signing needs the App Group `group.app.matewise.ios` (made on Apple's developer website 2026-12-27) on
        both `app.matewise.ios` and `app.matewise.ios.share`.
      - Not checked: the share buttons in the Chess.com and Lichess apps themselves (need a real phone).

### Next, ranked 2026-12-27 (Bach: "review, look for improvement, look at backlog, find opportunity from the market")

Status 2026-12-27: Your openings and items 1 to 7 are merged (PRs #45 to #52). `main` is the same code as TestFlight
build 30 (1.0.1). They go out in
1.0.2 (build 31, live since 2026-12-28). Checked in the iPhone simulator and on the
Android 14 emulator; not yet on a real phone.

What the market says, from eight pages (App Store listings and reviews, review write-ups; few reviews each, so a hint
rather than proof): game review behind a paywall or a daily limit is the most common complaint; next, not being told why
a move is wrong. Rivals charge $3 to $10 a month for puzzles from your own mistakes, a weekly report and opening checks,
which Matewise has for free.

1. **The clock in reviews** (merged, PR #46). Both sites write the clock time after every move, and nothing here used it.
   A mistake says "You played this in 2 seconds, with 2:31 on your clock" or "You had 12 seconds left here", and the
   review's summary says so when most mistakes share that cause.
2. **Review your newest games in one go** (merged, PR #47). Asked for in a rival's reviews ("analyze all button"). Ten
   at a time from the Games tab, about ten seconds each.
3. **Mixed workout** (merged, PR #48). Asked for in a rival's reviews ("infinite mixed workout"). Ten positions
   from your due mistakes, your openings and puzzles, weak theme first, with nothing said about what to look for. Each
   counts where it came from, and what you miss comes round once more at the end.
4. **A reason for every mistake** (merged, PR #49). The second most common complaint above, and it was true
   here too: in 20 club games, 40 of 146 mistakes and blunders only said "Stockfish prefers X". Now 5 do. The note says
   what the better move guards, attacks, threatens or trades, or what the reply gets, always checked on the board.
   Players just starting get it in plain words. Saved reviews rebuild their notes by themselves.
5. **Any game you review counts for today** (merged, PR #50): Today's 3 ticks its review whichever game you
   open, and the counters on You say what they count.
6. **Blunder check** (merged, PR #51). Three rivals added one this year (Chessalyz, Aimchess, Chessigma);
   Matewise had nothing for the look before you let go of a piece. Two moves from a real game, one of them loses
   something: pick the safe one, then the board plays what the other runs into and the note says it in words. Your own
   reviewed games come first, then a bundled set from Lichess puzzles (each starts with a real blunder; Stockfish found
   the safe move, `scripts/make-blunder-check.mts`). Players just starting get the ones lost on the next move. A missed
   one comes back from the next day on, and results are in the backup file.
7. **Every puzzle explains its own answer** (merged, PR #52). After a puzzle, the practice themes, the easy
   sets and the workout showed one of 17 stock sentences, sometimes about another idea than the puzzle's. Now the note
   is read off the solution (`src/lib/puzzle-notes.ts`): who protects the piece that mates and what blocks the king, what
   a fork hits and which piece falls, whose guard was taken away. More than four in five of the 680 bundled puzzles get one;
   the rest keep the theme's tip.
8. **Several positions at once** (C++ engine): faster reviews, but the riskiest of these. Its own week.
9. Waiting on others: the 2 GB Lichess data (Bach's OK), Android https links (Play signing key), checks on real phones.

## How to run

```bash
npm install        # also copies Stockfish into public/engine
npm run dev
```

`npm run typecheck`, `npm run lint`, `npm run build` must all pass before a merge.
In `mobile/`, `npx tsc --noEmit` and `npx expo lint` must pass too. A fresh checkout needs one
`npm run build` (or `npx next typegen`) before the root `npm run typecheck`, which reads Next's
generated route types.

## Known limits (v0.1)

- Games and progress live in one browser's localStorage; clearing site data loses them, and a
  heavy player fills it after roughly 150 reviewed games (the app warns when it's full).
- Explanations are rule-based. They're accurate about material and mate, but generic for
  positional mistakes ("your winning chances drop from 46% to 32%").
- The lite engine at depth 14 is far stronger than any human, but it can disagree with
  full-strength Stockfish on close calls between "good" and "inaccuracy".
