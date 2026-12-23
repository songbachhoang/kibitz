import type { GameMeta } from '@lib/types';

/** A public Chess.com blitz game (85 plies), used to time the engine until import is built. */
export const SAMPLE_GAME: GameMeta = {
  "id": "chesscom-live-188867542648",
  "source": "chesscom",
  "url": "https://www.chess.com/game/live/188867542648",
  "pgn": "[Event \"Live Chess\"]\n[Site \"Chess.com\"]\n[Date \"2026.12.06\"]\n[Round \"-\"]\n[White \"Hikaru\"]\n[Black \"ColinFederer\"]\n[Result \"1-0\"]\n[CurrentPosition \"8/2kn1p1p/3p1n2/1NpbpPp1/2P1P3/r2P3P/1R1KB1P1/8 b - - 1 43\"]\n[Timezone \"UTC\"]\n[ECO \"B51\"]\n[ECOUrl \"https://www.chess.com/openings/Sicilian-Defense-Canal-Attack-3...Nd7-4.a4-Nf6-5.Nc3\"]\n[UTCDate \"2026.12.06\"]\n[UTCTime \"11:52:05\"]\n[WhiteElo \"3461\"]\n[BlackElo \"2900\"]\n[TimeControl \"180\"]\n[Termination \"Hikaru won by resignation\"]\n[StartTime \"11:52:05\"]\n[EndDate \"2026.12.06\"]\n[EndTime \"11:55:50\"]\n[Link \"https://www.chess.com/game/live/188867542648\"]\n\n1. e4 {[%clk 0:03:00]} 1... c5 {[%clk 0:03:00]} 2. Nf3 {[%clk 0:02:59.2]} 2... d6 {[%clk 0:02:59.6]} 3. Bb5+ {[%clk 0:02:57.8]} 3... Nd7 {[%clk 0:02:57.5]} 4. a4 {[%clk 0:02:56.4]} 4... Nf6 {[%clk 0:02:56.2]} 5. Nc3 {[%clk 0:02:55.6]} 5... g6 {[%clk 0:02:55.6]} 6. O-O {[%clk 0:02:54.5]} 6... Bg7 {[%clk 0:02:55.1]} 7. Re1 {[%clk 0:02:54]} 7... O-O {[%clk 0:02:54.6]} 8. a5 {[%clk 0:02:53.3]} 8... a6 {[%clk 0:02:52.8]} 9. Bf1 {[%clk 0:02:53]} 9... b5 {[%clk 0:02:52.4]} 10. axb6 {[%clk 0:02:51.6]} 10... Bb7 {[%clk 0:02:52]} 11. d3 {[%clk 0:02:50.4]} 11... Qxb6 {[%clk 0:02:48.5]} 12. Nd2 {[%clk 0:02:49.1]} 12... Qc7 {[%clk 0:02:42.6]} 13. Nc4 {[%clk 0:02:47.3]} 13... Rfb8 {[%clk 0:02:37.1]} 14. Bg5 {[%clk 0:02:38.7]} 14... Bc6 {[%clk 0:02:31.1]} 15. Qc1 {[%clk 0:02:36.4]} 15... a5 {[%clk 0:02:28.2]} 16. Ra3 {[%clk 0:02:31.8]} 16... a4 {[%clk 0:02:24.6]} 17. h3 {[%clk 0:02:30.4]} 17... Rb4 {[%clk 0:02:23.4]} 18. Bh6 {[%clk 0:02:27.9]} 18... Rab8 {[%clk 0:02:10.6]} 19. Bxg7 {[%clk 0:02:22]} 19... Kxg7 {[%clk 0:02:10.5]} 20. Qa1 {[%clk 0:02:21]} 20... Nb6 {[%clk 0:02:04.3]} 21. Ne3 {[%clk 0:02:18.4]} 21... e6 {[%clk 0:01:57.3]} 22. Na2 {[%clk 0:02:13.9]} 22... Rb5 {[%clk 0:01:54.9]} 23. Nc3 {[%clk 0:02:13.1]} 23... Rb4 {[%clk 0:01:53.5]} 24. Ncd1 {[%clk 0:02:09.3]} 24... Nbd7 {[%clk 0:01:50.2]} 25. c3 {[%clk 0:02:05.9]} 25... Rb3 {[%clk 0:01:49.6]} 26. f4 {[%clk 0:02:05.3]} 26... e5 {[%clk 0:01:46.4]} 27. f5 {[%clk 0:02:02.9]} 27... Nb6 {[%clk 0:01:26.3]} 28. c4 {[%clk 0:01:58.1]} 28... Nbd7 {[%clk 0:01:21.8]} 29. Rxb3 {[%clk 0:01:55.2]} 29... Rxb3 {[%clk 0:01:19.7]} 30. Nc3 {[%clk 0:01:54.3]} 30... Qb7 {[%clk 0:01:16.9]} 31. Re2 {[%clk 0:01:52.4]} 31... Qb4 {[%clk 0:01:13.5]} 32. Rc2 {[%clk 0:01:48.1]} 32... a3 {[%clk 0:01:09.3]} 33. bxa3 {[%clk 0:01:48]} 33... Qxa3 {[%clk 0:01:07.5]} 34. Qxa3 {[%clk 0:01:44.5]} 34... Rxa3 {[%clk 0:01:07.4]} 35. Be2 {[%clk 0:01:42.5]} 35... g5 {[%clk 0:01:04.9]} 36. Kf2 {[%clk 0:01:41.2]} 36... Kf8 {[%clk 0:01:02]} 37. Ke1 {[%clk 0:01:40.4]} 37... Ke7 {[%clk 0:01:00.8]} 38. Kd2 {[%clk 0:01:39.9]} 38... Kd8 {[%clk 0:00:59.9]} 39. Rb2 {[%clk 0:01:39.2]} 39... Kc7 {[%clk 0:00:58.9]} 40. Nc2 {[%clk 0:01:38.8]} 40... Ra7 {[%clk 0:00:57.1]} 41. Ne3 {[%clk 0:01:37.8]} 41... Ra3 {[%clk 0:00:56]} 42. Ned5+ {[%clk 0:01:36.2]} 42... Bxd5 {[%clk 0:00:54.6]} 43. Nb5+ {[%clk 0:01:34.5]} 1-0\n",
  "white": "Hikaru",
  "black": "ColinFederer",
  "whiteElo": 3461,
  "blackElo": 2900,
  "result": "1-0",
  "endTime": 1796558150000,
  "timeClass": "blitz",
  "opening": "Sicilian Defense Canal Attack"
};

/** Games to try a review on without an account: a real blitz game, a club game, two famous traps. */
export const SAMPLE_GAMES: GameMeta[] = [
  SAMPLE_GAME,
  {
    id: "sample-club",
    source: "pgn",
    pgn: `[White "White"] [Black "Black"] [Result "0-1"]
1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. d3 Nf6 5. Nc3 d6 6. Bg5 h6 7. Bh4 g5 8. Bg3 Bg4 9. h3 Bxf3 10. Qxf3 Nd4 11. Qd1 Qe7 12. O-O h5 13. Nd5 Nxd5 14. Bxd5 h4 15. Bh2 g4 16. hxg4 h3 17. c3 hxg2 18. Kxg2 Rxh2+ 19. Kxh2 Qh4+ 20. Kg2 Qxg4+ 21. Kh1 Qh3+ 22. Kg1 Nf3+ 23. Qxf3 Qxf3 0-1`,
    white: "White",
    black: "Black",
    result: "0-1",
    endTime: Date.UTC(2026, 11, 5),
    opening: "Italian Game",
  },
  {
    id: "sample-blackburne",
    source: "pgn",
    pgn: `[White "White"] [Black "Black"] [Result "0-1"]
1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3# 0-1`,
    white: "White",
    black: "Black",
    result: "0-1",
    endTime: Date.UTC(2026, 11, 4),
    opening: "Blackburne Shilling Gambit",
  },
  {
    id: "sample-legal",
    source: "pgn",
    pgn: `[White "White"] [Black "Black"] [Result "1-0"]
1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 4. Nc3 g6 5. Nxe5 Bxd1 6. Bxf7+ Ke7 7. Nd5# 1-0`,
    white: "White",
    black: "Black",
    result: "1-0",
    endTime: Date.UTC(2026, 11, 3),
    opening: "Philidor Defense",
  },
];

/** "Try a sample game": the club game, with a few clear moments for either side. */
export const SAMPLE_REVIEW = { pathname: '/game/[id]', params: { id: 'sample-club' } } as const;
