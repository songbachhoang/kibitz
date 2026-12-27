# Move notes on 20 club games

Every inaccuracy, mistake and blunder in 20 rated rapid games between 1200–1700 players (a public
Lichess arena, names left out), reviewed with the phone's settings. Under each note: the engine
line after the move played, and the engine's line from the position before it. Made by
`npx tsx scripts/print-notes.mts`.

219 notes in all.

## Game 1: Sicilian Defense: Old Sicilian (White 1637, Black 1412)

**13.exd5** · Inaccuracy · 54% → 49%

> 13.Nd2 was better: it guards your pawn on e4.

After the move: 13.exd5 exd5 14.Qe2 Qd6 15.Nd2 Nxg4 16.Qxg4 Rf7 17.Be3  
Stockfish's line: 13.Nd2 Qe8 14.Bxf6 Bxf6 15.Qb3 Qd7 16.Nxf6+ Rxf6

**13…Qxd5** · Mistake · 51% → 36%

> Taking on d5 with the pawn, 13…exd5, was better.

After the move: 13…Qxd5 14.Nd2 Nxg4 15.Qxg4 b6 16.a4 h6 17.Be3 Kh7  
Stockfish's line: 13…exd5 14.Qe2 Qd6 15.Nd2 Nxg4 16.Qxg4 Rf7 17.Be3

**16.Qe2** · Inaccuracy · 59% → 52%

> After 16…Rf4 17.g3 Qf3 18.Qd1 Rff8 19.Nd2 Qxd3, you lose a pawn. 16.Nd2 was better: nothing is lost there (16.Nd2 Raf8 17.Qe2 Rf4).

After the move: 16.Qe2 Rf4 17.g3 Qf3 18.Qd1 Rff8 19.Nd2 Qxd3 20.Qe1  
Stockfish's line: 16.Nd2 Raf8 17.Qe2 Rf4 18.g3 R4f5 19.Nc4 Rf3

**17.Rd1** · Mistake · 57% → 43%

> After 17…e4 18.Nd2 exd3, you lose a pawn. 17.Nd2 was better: the knight covers e4, so that doesn't work.

After the move: 17.Rd1 e4 18.Nd2 exd3 19.Qe3 Ne5 20.f3 b5 21.b3  
Stockfish's line: 17.Nd2 Rf4 18.g3 Rf5 19.Ne4 b6 20.Rad1 a5

**17…b5** · Mistake · 57% → 39%

> You missed 17…e4: it wins a pawn (18.Nd2 exd3).

After the move: 17…b5 18.Nd2 Rf4 19.g3 Rf5 20.Ne4 Rdf8 21.Qe3 Rf3  
Stockfish's line: 17…e4 18.Nd2 exd3 19.Qe3 Ne5 20.f3 b5 21.b3

**18.Na3** · Mistake · 61% → 47%

> After 18…Rdf8 19.Rf1 Rf4 20.g3 Rf3 21.Rad1 Qxa2, you lose a pawn. 18.Nd2 was better: nothing is lost there (18.Nd2 Rf4 19.g3 Rf5).

After the move: 18.Na3 Rdf8 19.Rf1 Rf4 20.g3 Rf3 21.Rad1 Qxa2 22.Rd2  
Stockfish's line: 18.Nd2 Rf4 19.g3 Rf5 20.Ne4 Rdf8 21.Qe3 Rf3

**18…Kg7** · Inaccuracy · 53% → 46%

> You missed 18…Rdf8: it wins a pawn (19.Rf1 Rf4 20.g3 Rf3 21.Rad1 Qxa2).

After the move: 18…Kg7 19.Nc2 Rdf8 20.Ne3 Qd8 21.Rf1 Rf4 22.g3 Rf3  
Stockfish's line: 18…Rdf8 19.Rf1 Rf4 20.g3 Rf3 21.Rad1 Qxa2 22.Rd2

**19.Qe4** · Inaccuracy · 54% → 48%

> 19…Rf4 then attacks your queen. 19.Nc2 was better.

After the move: 19.Qe4 Rf4 20.Qxd5 exd5 21.g3 Rf7 22.Nc2 a5 23.Rd2  
Stockfish's line: 19.Nc2 Rdf8 20.Ne3 Qd8 21.Rf1 Rf4 22.g3 Rf3

**20…Rxd1+** · Mistake · 47% → 36%

> Taking on d1 looked free, but the rook on a1 defends it: after 21.Rxd1 Rf7 22.Rd6 Rc7 23.Rxe6, you lose a pawn. 20…Rff8 was better: it keeps your pieces active (37 moves instead of 24) and puts your rook on the open d-file.

After the move: 20…Rxd1+ 21.Rxd1 Rf7 22.Rd6 Rc7 23.Rxe6 Kf7 24.Rd6 Ke7  
Stockfish's line: 20…Rff8 21.Nc2 Kf6 22.Ne3 Ke7 23.a4 Rxd1+ 24.Rxd1

**21…Rf4** · Inaccuracy · 32% → 26%

> After 22.Rd6 Nb8 23.f3 Rf8 24.Rxe6, you lose a pawn. Stockfish prefers 21…Rf8 (then 22.Rd7+ Rf7 23.Rd6 Rc7 24.Rxe6).

After the move: 21…Rf4 22.Rd6 Nb8 23.f3 Rf8 24.Rxe6 Rd8 25.Re7+ Kf6  
Stockfish's line: 21…Rf8 22.Rd7+ Rf7 23.Rd6 Rc7 24.Rxe6 Kf7 25.Rd6

**22…b4** · Mistake · 25% → 14%

> After 23.Nc4 Rf7 24.Rd6 Rc7 25.Rxe6, you lose a pawn. 22…Rf7 was better: it avoids an isolated pawn on e6 (22…b4 23.Nc4 Rf7 24.Rd6).

After the move: 22…b4 23.Nc4 Rf7 24.Rd6 Rc7 25.Rxe6 a5 26.Nb6 bxc3  
Stockfish's line: 22…Rf7 23.Rd6 Rc7 24.Rxe6 Kf7 25.Rd6 Ke7 26.Rd5

**27.Rxe6** · Inaccuracy · 86% → 77%

> 27.a4 was better: it gives you a passed pawn on a4.

After the move: 27.Rxe6 Nxc3 28.Rxe5 Nxa2 29.Rxc5 Rf4 30.Ne5 Rf6 31.Nd3  
Stockfish's line: 27.a4 Nxc3 28.g3 Rh5 29.Ra7+ Kf6 30.Kg2 g5

**28.a4** · Mistake · 78% → 62%

> 28.Re7+ was better: it gives you a passed pawn on a2.

After the move: 28.a4 Ne2+ 29.Kf2 Nf4 30.Kg3 Rh1 31.Rxe5 Ne2+ 32.Kf2  
Stockfish's line: 28.Re7+ Kf6 29.Rxe5 Ne2+ 30.Kf2 Nc3 31.a3 h5

**29.Rxe5** · Inaccuracy · 66% → 56%

> Taking on e5 with the knight, 29.Nxe5, was better.

After the move: 29.Rxe5 Rf4 30.Nd6 Rf8 31.Re7+ Kf6 32.Rxh7 Ke5 33.Nf7+  
Stockfish's line: 29.Nxe5 Nc3 30.Rc6 Ne2+ 31.Kf2 Nf4 32.Rc7+ Kg8

**29…Rh5** · Inaccuracy · 44% → 38%

> 29…Rf4 was better: it puts your rook on the half-open f-file (29…Rf4 30.Nd6 Rf8 31.Re7+).

After the move: 29…Rh5 30.Re7+ Kf6 31.Rb7 Nc3 32.Rb6+ Ke7 33.Rb2 Kd7  
Stockfish's line: 29…Rf4 30.Nd6 Rf8 31.Re7+ Kf6 32.Rxh7 Ke5 33.Nf7+

**32.e5+** · Mistake · 73% → 54%

> 32.g3 was better: it gives you a passed pawn on e4.

After the move: 32.e5+ Ke6 33.g4 Ne2+ 34.Kf2 Rh2+ 35.Ke3 Nd4 36.f4  
Stockfish's line: 32.g3 Nb5 33.Ra6+ Kg7 34.Kg2 Nd4 35.f4 Nc2

**33.Ra6+** · Inaccuracy · 56% → 50%

> 33.g4 was better: it attacks the rook on h5.

After the move: 33.Ra6+ Kd5 34.g4 Rg5 35.Ne3+ Kd4 36.f4 Ne2+ 37.Kf2  
Stockfish's line: 33.g4 Ne2+ 34.Kf2 Rh2+ 35.Ke3 Nc1 36.f4 Kd5

**35.Ra5** · Mistake · 46% → 32%

> This lets Black's king come forward with 35…Kd4. 35.Nc2 was better: it stops that.

After the move: 35.Ra5 Kd4 36.Nc2+ Kd3 37.Na3 Rd5 38.Ra7 h5 39.Rb7  
Stockfish's line: 35.Nc2 Kd5 36.Kf2 Re5 37.Ne3+ Kd4 38.Rd6+ Nd5

**36.Ng4** · Inaccuracy · 33% → 24%

> 36.Nc2+ was better: it doesn't give your opponent a passed pawn on c4.

After the move: 36.Ng4 c4 37.Ra8 Nd5 38.Nf2 Re5 39.Kh2 Nb4 40.Rb8  
Stockfish's line: 36.Nc2+ Kd3 37.Na3 Rd5 38.Ra7 h5 39.Rc7 Nd1

**36…Ne2+** · Mistake · 76% → 60%

> 36…c4 was better: it gives you a passed pawn on c4.

After the move: 36…Ne2+ 37.Kf2 Nf4 38.Ra7 c4 39.Ne3 Rb5 40.Rd7+ Nd5  
Stockfish's line: 36…c4 37.Ra8 Nd5 38.Nf2 Re5 39.Kh2 Nb4 40.Rb8

**38.Ra4+** · Inaccuracy · 39% → 30%

> 38.Ra7 was better: it puts your rook on the open d-file (38.Ra7 c4 39.Rd7+ Nd5).

After the move: 38.Ra4+ c4 39.Ne3 Rc5 40.Ra7 Nd5 41.Rd7 c3 42.Nc2+  
Stockfish's line: 38.Ra7 c4 39.Rd7+ Nd5 40.Ne3 Kc5 41.Nxd5 Rxd5

**39…Nd3+** · Inaccuracy · 69% → 60%

> 39…Rc5 was better: it guards your pawn on c4.

After the move: 39…Nd3+ 40.Ke2 Nc1+ 41.Kd2 Nb3+ 42.Ke2 Rc5 43.Ra7 h5  
Stockfish's line: 39…Rc5 40.Ra7 h5 41.Re7 Re5 42.Nc2+ Kc3 43.Rxe5

**40…Re5** · Blunder · 56% → 0%

> This allows mate in 1: 41.Rxc4#. 40…Nc1+ was much better: it avoids the mate.

After the move: 40…Re5 41.Rxc4#  
Stockfish's line: 40…Nc1+ 41.Kd2 Nb3+ 42.Ke2 Rc5 43.Ra7 h5 44.Rd7+

## Game 2: Four Knights Game (White 1243, Black 1228)

**6…Bxd4** · Mistake · 46% → 32%

> Taking on d4 looked free, but the queen on d1 defends it: after 7.Qxd4, you've given your bishop for a pawn. 6…Bd6 was better: it gets your bishop out of reach of the pawn on d4.

After the move: 6…Bxd4 7.Qxd4 Nc6 8.Qd3 Qe7 9.Bg5 h6 10.Bh4 g5  
Stockfish's line: 6…Bd6 7.dxe5 Bxe5 8.Bd3 d5 9.exd5 Bxc3+ 10.bxc3

**8.Qd1** · Mistake · 68% → 55%

> 8.Bf4 was better: it keeps your pieces active (52 moves instead of 38) and develops another piece.

After the move: 8.Qd1 O-O 9.Be3 Re8 10.Qd2 a6 11.Be2 b5 12.O-O-O  
Stockfish's line: 8.Bf4 Nc6 9.Qd2 a6 10.O-O-O Be6 11.g4 Qe7

**8…Nc6** · Inaccuracy · 45% → 37%

> 8…O-O was better: it gets your king castled.

After the move: 8…Nc6 9.g4 O-O 10.Bg2 Rb8 11.f4 Nd7 12.Be3 b5  
Stockfish's line: 8…O-O 9.Be3 Re8 10.Qd2 a6 11.Be2 b5 12.O-O-O

**9.Bc4** · Inaccuracy · 63% → 57%

> A small slip. Stockfish prefers 9.g4 (then 9…O-O 10.Bg2 Rb8 11.f4 Nd7).

After the move: 9.Bc4 Be6 10.Bd3 d5 11.O-O dxe4 12.Nxe4 Nxe4 13.Bxe4  
Stockfish's line: 9.g4 O-O 10.Bg2 Rb8 11.f4 Nd7 12.Be3 b5

**9…Qe7** · Inaccuracy · 43% → 38%

> 9…Be6 was better: it chases the bishop off c4 first (10.Bd3 d5 11.O-O).

After the move: 9…Qe7 10.O-O O-O 11.Re1 Ne5 12.Bf1 Bd7 13.b3 Rfe8  
Stockfish's line: 9…Be6 10.Bd3 d5 11.O-O dxe4 12.Nxe4 Nxe4 13.Bxe4

**10…Ng8** · Mistake · 38% → 20%

> After 11.Nd5 Qd8 12.Bg5 Qxg5 13.Nxc7+ Ke7 14.Nxa8, you've given your rook and a pawn for a bishop. 10…Bd7 was better: it develops another piece.

After the move: 10…Ng8 11.Nd5 Qd8 12.Bg5 Qxg5 13.Nxc7+ Ke7 14.Nxa8 Nf6  
Stockfish's line: 10…Bd7 11.Re1 Ne5 12.Bf1 O-O 13.a4 Rfe8 14.f3

**11.Bf4** · Mistake · 80% → 67%

> You missed 11.Nd5: it wins Black's rook and a pawn for a bishop (11…Qd8 12.Bg5 Qxg5 13.Nxc7+ Ke7 14.Nxa8).

After the move: 11.Bf4 Nf6 12.Bg3 O-O 13.Re1 Ne5 14.Bf1 g5 15.Qd2  
Stockfish's line: 11.Nd5 Qd8 12.Bg5 Qxg5 13.Nxc7+ Ke7 14.Nxa8 Nf6

**11…Qf6** · Mistake · 33% → 21%

> White was already threatening 12.Nd5. 11…Qf6 doesn't deal with it: after 12.Nd5 Qd8 13.Bg5 Qxg5 14.Nxc7+ Kd7 15.Nxa8, you've given your rook and a pawn for a bishop. 11…Nf6 was better: the knight covers d5, so that doesn't work.

After the move: 11…Qf6 12.Nd5 Qd8 13.Bg5 Qxg5 14.Nxc7+ Kd7 15.Nxa8 b6  
Stockfish's line: 11…Nf6 12.Bg3 O-O 13.Re1 Ne5 14.Bf1 g5 15.Qd2

**12…Qg6** · Mistake · 22% → 3%

> White was already threatening 13.Nxc7+, which forks your king and your rook. 12…Qg6 doesn't deal with it: after 13.Nxc7+ Kd8 14.Nxa8 Bxh3 15.Qxd6+ Qxd6 16.Bxd6, you lose your rook and a pawn. 12…Qd8 was better: the queen covers c7 and d6, so none of that works.

After the move: 12…Qg6 13.Nxc7+ Kd8 14.Nxa8 Bxh3 15.Qxd6+ Qxd6 16.Bxd6 Bg4  
Stockfish's line: 12…Qd8 13.Bg5 Qxg5 14.Nxc7+ Ke7 15.Nxa8 Nf6 16.Nc7

**15.Nxf6** · Mistake · 92% → 76%

> 15.e5 was better: it opens the e-file for your rook.

After the move: 15.Nxf6 gxf6 16.Bf1 Ne5 17.Qb3 b6 18.Re3 h5 19.Qd5  
Stockfish's line: 15.e5 Nxe5 16.Bxe5 dxe5 17.Rxe5 Nd7 18.Re3 Rf8

**15…Qxf6** · Mistake · 24% → 7%

> 16.e5 then attacks your queen. Taking on f6 with the pawn, 15…gxf6, was better.

After the move: 15…Qxf6 16.e5 dxe5 17.Qd5+ Bd7 18.Rad1 Qf5 19.Bxe5 Kc8  
Stockfish's line: 15…gxf6 16.Bf1 Ne5 17.Qb3 b6 18.Re3 h5 19.Qd5

**16.Rad1** · Blunder · 93% → 55%

> 16.e5 was much better: it attacks the queen on f6 and blocks the queen's line to your pawn on b2.

After the move: 16.Rad1 g5 17.Bc1 Qxf3 18.gxf3 f6 19.Kh2 Ke7 20.f4  
Stockfish's line: 16.e5 dxe5 17.Qd5+ Bd7 18.Rad1 Qf5 19.Bxe5 Kc8

**16…h6** · Blunder · 45% → 6%

> White was already threatening 17.e5. 16…h6 doesn't deal with it: after 17.e5 Nxe5 18.Rxe5, you've given your knight for a pawn. 16…g5 was much better: it kicks the bishop off f4 first (17.Bc1 Qxf3 18.gxf3).

After the move: 16…h6 17.e5 Nxe5 18.Rxe5 Re8 19.Re3 Rxe3 20.Qxe3 Bd7  
Stockfish's line: 16…g5 17.Bc1 Qxf3 18.gxf3 f6 19.Kh2 Ke7 20.f4

**17.b4** · Blunder · 94% → 53%

> You missed 17.e5: it wins Black's knight for a pawn (17…Nxe5 18.Rxe5).

After the move: 17.b4 g5 18.b5 Qxf4 19.Qxf4 gxf4 20.bxc6 bxc6 21.Bxf7  
Stockfish's line: 17.e5 Nxe5 18.Rxe5 Re8 19.Re3 Rxe3 20.Qxe3 Bd7

**18.Bh2** · Inaccuracy · 53% → 48%

> 18.b5 was better: it takes your pawn out of danger and attacks the knight on c6.

After the move: 18.Bh2 Qxf3 19.gxf3 Be6 20.Bb3 Bxb3 21.axb3 f6 22.c4  
Stockfish's line: 18.b5 Qxf4 19.Qxf4 gxf4 20.bxc6 bxc6 21.Bxf7 Ke7

**19…Nxb4** · Blunder · 52% → 30%

> 19…Be6 was much better: it chases the bishop off c4 first (20.Bb3 Bxb3 21.axb3).

After the move: 19…Nxb4 20.Be5 Rg8 21.Bf6+ Ke8 22.e5 Be6 23.exd6 Kd7  
Stockfish's line: 19…Be6 20.Bb3 Bxb3 21.axb3 f6 22.b5 Ne5 23.Re3

**20.c3** · Mistake · 70% → 54%

> You missed 20.Be5: it wins a pawn (20…Rg8 21.Bf6+ Ke8 22.e5 Be6 23.exd6).

After the move: 20.c3 Nc6 21.e5 d5 22.Bxd5 Ke7 23.e6 Bxe6 24.Rb1  
Stockfish's line: 20.Be5 Rg8 21.Bf6+ Ke8 22.e5 Be6 23.exd6 Kd7

**20…Nxa2** · Blunder · 46% → 15%

> 20…Nc6 was much better: it gets your knight out of reach of the pawn on c3.

After the move: 20…Nxa2 21.Be5 Rf8 22.Bf6+ Ke8 23.e5 Be6 24.exd6 Kd7  
Stockfish's line: 20…Nc6 21.e5 d5 22.Bxd5 Ke7 23.e6 Bxe6 24.Rb1

**21…Bxh3** · Inaccuracy · 19% → 9%

> 21…Be6 was better: it guards your pawn on f7 and attacks the bishop on a2.

After the move: 21…Bxh3 22.e5 d5 23.Bxd5 Ke7 24.e6 Bxe6 25.Bxb7 Rad8  
Stockfish's line: 21…Be6 22.c4 f6 23.f4 gxf4 24.Bxf4 a5 25.Rd2

**23…g4** · Inaccuracy · 14% → 5%

> You missed 23…Be6: it wins a pawn (24.c4 Bxc4).

After the move: 23…g4 24.f4 Rf6 25.Bg3 Ke7 26.e5 Re6 27.f5  
Stockfish's line: 23…Be6 24.c4 Bxc4 25.e5 Bf7 26.Bg4 Re8 27.exd6

**29…Kc8** · Blunder · 2% → 0%

> This allows a back-rank mate in 1: 30.Rd8#. 29…Kc6 was much better: it avoids the mate.

After the move: 29…Kc8 30.Rd8#  
Stockfish's line: 29…Kc6 30.Re6+ Kb5 31.Rd5+ Ka4 32.Rd8 Rc4 33.Rxa8

## Game 3: Scotch Game: Benima Defense (White 1711, Black 1640)

**13…Nf6** · Inaccuracy · 36% → 30%

> A small slip. Stockfish prefers 13…Be6 (then 14.Re1 Bxb3 15.Rxe5+ Be6 16.Nc3).

After the move: 13…Nf6 14.Re1 Kd6 15.Na3 Bd4+ 16.Be3 Bxe3+ 17.Rxe3 Re8  
Stockfish's line: 13…Be6 14.Re1 Bxb3 15.Rxe5+ Be6 16.Nc3 Kf7 17.Bg5

**15…Be6** · Blunder · 29% → 7%

> After 16.Nb5+ Kc6 17.Bxe6 Bxh2+ 18.Kxh2 Kxb5, you've given your bishop for a pawn. 15…Bd4+ was much better: nothing is lost there (15…Bd4+ 16.Be3 Bxe3+ 17.Rxe3).

After the move: 15…Be6 16.Nb5+ Kc6 17.Bxe6 Bxh2+ 18.Kxh2 Kxb5 19.a4+ Kc6  
Stockfish's line: 15…Bd4+ 16.Be3 Bxe3+ 17.Rxe3 c6 18.Rd1+ Kc7 19.Re7+

## Game 4: Nimzo-Larsen Attack: Modern Variation (White 1590, Black 1400)

**3…Nf6** · Mistake · 53% → 40%

> White was already threatening 4.Nxe5. 3…Nf6 doesn't deal with it: after 4.Nxe5 Nxe5 5.Bxe5, you lose a pawn. 3…e4 was better: it moves your pawn out of the way.

After the move: 3…Nf6 4.Nxe5 Nxe5 5.Bxe5 d5 6.e3 h5 7.c4 c6  
Stockfish's line: 3…e4 4.Nd4 Nxd4 5.Bxd4 d5 6.e3 Bf5 7.d3

**5…Qe7** · Inaccuracy · 41% → 32%

> After 6.Bxc7, you lose a pawn. 5…c6 was better: nothing is lost there (5…c6 6.e3 d5 7.d3).

After the move: 5…Qe7 6.Bxc7 d5 7.Bf4 Bg4 8.Be3 Rc8 9.a4 h5  
Stockfish's line: 5…c6 6.e3 d5 7.d3 Bb4+ 8.c3 Ba5 9.Be2

**6.Bc3** · Mistake · 68% → 55%

> You missed 6.Bxc7: it wins a pawn.

After the move: 6.Bc3 b6 7.Bb2 Bb7 8.Nc3 a6 9.e3 g6 10.Ne2  
Stockfish's line: 6.Bxc7 d5 7.Bf4 Bg4 8.Be3 Rc8 9.a4 h5

**6…d6** · Inaccuracy · 45% → 39%

> 6…b6 was better: it develops another piece (6…b6 7.Bb2 Bb7 8.Nc3).

After the move: 6…d6 7.e3 h5 8.Bb2 d5 9.Qf3 Be6 10.Ba3 Qd7  
Stockfish's line: 6…b6 7.Bb2 Bb7 8.Nc3 a6 9.e3 g6 10.Ne2

**12…Be7** · Inaccuracy · 28% → 23%

> A small slip in a hard position. Stockfish prefers 12…h5 (then 13.Nf3 d5 14.Qd2 Bf5 15.h3).

After the move: 12…Be7 13.b4 h5 14.h4 d5 15.a4 Ng4 16.b5 f6  
Stockfish's line: 12…h5 13.Nf3 d5 14.Qd2 Bf5 15.h3 Bd6 16.b4

**13…Rhe8** · Inaccuracy · 27% → 18%

> A small slip in a hard position. Stockfish prefers 13…h5 (then 14.h4 Ng4 15.b4 d5 16.a4).

After the move: 13…Rhe8 14.b4 h5 15.a4 h4 16.a5 a6 17.b5 d5  
Stockfish's line: 13…h5 14.h4 Ng4 15.b4 d5 16.a4 Bh7 17.Bd2

**14.f4** · Mistake · 82% → 66%

> 14.b4 was better: it keeps the pawns in front of your king.

After the move: 14.f4 c5 15.Nf3 Nd5 16.Bd2 Bf6 17.e4 Nc3 18.Qe1  
Stockfish's line: 14.b4 h5 15.a4 h4 16.a5 a6 17.b5 d5

**17…Kb8** · Inaccuracy · 18% → 9%

> White was already threatening 18.h3. 17…Kb8 doesn't deal with it: after 18.h3 Nh6 19.f5 Nxf5 20.exf5 Bxf5, you've given your knight for two pawns. 17…c5 was better: it kicks the bishop off d4 first (18.Bb2 f5 19.Re1).

After the move: 17…Kb8 18.h3 Nh6 19.f5 Nxf5 20.exf5 Bxf5 21.g4 Be6  
Stockfish's line: 17…c5 18.Bb2 f5 19.Re1 Nf6 20.Bh3 Re6 21.Qd2

**20…Qxf5** · Inaccuracy · 7% → 2%

> Taking on f5 looked free, but the rook on f1 defends it: after 21.Rxf5, you've given your queen for a pawn. 20…Re2 was better: it keeps your pieces active (44 moves instead of 31).

After the move: 20…Qxf5 21.Rxf5 Re2 22.Bf1 Re6 23.g4 h5 24.g5 b6  
Stockfish's line: 20…Re2 21.Bf3 Ree8 22.Qf4 c5 23.Bc3 h6 24.g4

## Game 5: Italian Game: Two Knights Defense, Knight Attack, Normal Variation (White 1558, Black 1497)

**7…Ke8** · Mistake · 41% → 22%

> After 8.Bxd5, you lose your knight. 7…Ke6 was better: the king covers d5, so that doesn't work.

After the move: 7…Ke8 8.Bxd5 Qf6 9.Bxc6+ bxc6 10.Qh5+ g6 11.Qe2 Bf5  
Stockfish's line: 7…Ke6 8.Nc3 Nb4 9.Bb3 c6 10.a3 Qf6 11.Qe4

**15…Rh5** · Inaccuracy · 14% → 8%

> 16.Nf6+ forks your king, your queen and your rook: after 16…Kd8 17.Nxh5 gxh5 18.Qxh5, you've given your rook and a pawn for a knight. 15…Bb7 was better: nothing is lost there (15…Bb7 16.Qh4 Qf7 17.Be3).

After the move: 15…Rh5 16.Nf6+ Kd8 17.Nxh5 gxh5 18.Qxh5 Kc8 19.Re1 Kb7  
Stockfish's line: 15…Bb7 16.Qh4 Qf7 17.Be3 c5 18.b3 Be7 19.Qg4

**32…Qb4** · Blunder · 10% → 0%

> This allows mate in 7, starting with 33.Qxc7+. 32…Qxe5 was much better: the queen covers c7 and e7, and there's no mate.

After the move: 32…Qb4 33.Qxc7+ Ka6 34.Qxc6+ Qb6 35.Qc4+ Kb7 36.Re7+ Bd7  
Stockfish's line: 32…Qxe5 33.Rxe5 Bg6 34.h4 Rh8 35.Bg5 Re8 36.Rxe8

**35…Qa5** · Blunder · 1% → 0%

> This allows mate in 6, starting with 36.Qc6+. 35…Qb7 was much better: the queen covers c6 and e7 and d7 and c7 and b5, and there's no mate.

After the move: 35…Qa5 36.Qc6+ Qb6 37.Qc4+ Kb7 38.Re7+ Bd7 39.Rxd7+ Qc7  
Stockfish's line: 35…Qb7 36.Qe8 Qd7 37.Qe5 Be4 38.Qxe4 Kb6 39.Qb4+

**36.Qb8** · Blunder · 100% → 0%

> You had a forced mate in 6, starting with 36.Qc6+.

After the move: 36.Qb8 Qxe1#  
Stockfish's line: 36.Qc6+ Qb6 37.Qc4+ Kb7 38.Re7+ Bd7 39.Rxd7+ Qc7

## Game 6: Sicilian Defense: Old Sicilian (White 1014, Black 1544)

**4…g5** · Inaccuracy · 46% → 37%

> 4…e5 was better: it takes space in the center.

After the move: 4…g5 5.d4 Bg7 6.d5 Na5 7.Nd2 d6 8.O-O Nf6  
Stockfish's line: 4…e5 5.Nd5 Nf6 6.c3 Be7 7.O-O d6 8.Re1

**5.d3** · Inaccuracy · 63% → 53%

> 5.d4 was better: it threatens 6.dxc5, winning the pawn.

After the move: 5.d3 Bg7 6.Be3 d6 7.h3 Be6 8.Bxe6 fxe6 9.O-O  
Stockfish's line: 5.d4 Bg7 6.d5 Na5 7.Nd2 d6 8.O-O Nf6

**8.Nh2** · Inaccuracy · 56% → 50%

> 8.hxg4 was better: it takes the pawn on g4.

After the move: 8.Nh2 Bxc3+ 9.bxc3 gxh3 10.gxh3 Nf6 11.Ng4 Nxg4 12.hxg4  
Stockfish's line: 8.hxg4 Bxg4 9.Qd2 Qa5 10.Bb3 b5 11.Rh4 Bxf3

**8…g3** · Blunder · 50% → 26%

> 8…g3 offers the pawn to open lines at White's king, but 9.fxg3 just takes it, and the attack isn't worth the pawn. 8…Bxc3+ was much better: it trades your bishop for the knight.

After the move: 8…g3 9.fxg3 a6 10.O-O e6 11.a4 Nf6 12.Ba2 b6  
Stockfish's line: 8…Bxc3+ 9.bxc3 gxh3 10.gxh3 Nf6 11.Ng4 Nxg4 12.hxg4

**9.Qf3** · Blunder · 74% → 36%

> After 9…Bxc3+ 10.bxc3 gxh2 11.Qxf7+, you've given your knight for a pawn. 9.fxg3 was much better: it wins a pawn.

After the move: 9.Qf3 Bxc3+ 10.bxc3 gxh2 11.Qxf7+ Kd7 12.d4 Qa5 13.O-O-O  
Stockfish's line: 9.fxg3 a6 10.O-O e6 11.a4 Nf6 12.Ba2 b6

**12.Qg7** · Mistake · 38% → 21%

> 12.d4 was better: it takes space in the center.

After the move: 12.Qg7 Nf6 13.Bb3 h5 14.h4 Rh7 15.Qg3 b5 16.a4  
Stockfish's line: 12.d4 cxd4 13.cxd4 Qa5+ 14.Bd2 Qa4 15.Rd1 b6

**13.Bxh6** · Mistake · 18% → 7%

> After 13…Rh7 14.Qf8 Qxf8 15.Bxf8 Ke8 16.Bxe7 Kxe7, you've given your bishop for two pawns. 13.Bf4 was better: nothing is lost there (13.Bf4 Rh7 14.Qg3 Qa5).

After the move: 13.Bxh6 Rh7 14.Qf8 Qxf8 15.Bxf8 Ke8 16.Bxe7 Kxe7 17.Bb3  
Stockfish's line: 13.Bf4 Rh7 14.Qg3 Qa5 15.Kd2 b5 16.Bg8 Rh8

## Game 7: Italian Game: Giuoco Pianissimo, Normal (White 1493, Black 1625)

**8.Qf3** · Blunder · 47% → 13%

> 8.Nc3 was much better: it develops another piece.

After the move: 8.Qf3 d5 9.exd5 Nd4 10.Qd1 b5 11.Bb3 Nxb3 12.cxb3  
Stockfish's line: 8.Nc3 d6 9.Nf3 Nh5 10.O-O Nf4 11.Nd5 Nxd5

**9…b5** · Mistake · 84% → 71%

> 9…d5 was better: it kicks the bishop off c4 first (10.Bb3 Bg4 11.f3).

After the move: 9…b5 10.Bb3 Nxb3 11.cxb3 d5 12.Nd2 Ra6 13.O-O dxe4  
Stockfish's line: 9…d5 10.Bb3 Bg4 11.f3 Bd7 12.h4 h6 13.Nh3

**12.Nc3** · Mistake · 37% → 26%

> 12.O-O was better: it gets your king castled.

After the move: 12.Nc3 d5 13.O-O Bg4 14.f3 Bc8 15.exd5 b4 16.Ne2  
Stockfish's line: 12.O-O Re8 13.Re1 d5 14.exd5 cxd5 15.h3 Qd6

**14.Nge4** · Inaccuracy · 25% → 18%

> 14.Nxd5 was better: it stops your opponent's knight settling on d5.

After the move: 14.Nge4 f5 15.Ng3 f4 16.Nge4 f3 17.g3 b4 18.Nb1  
Stockfish's line: 14.Nxd5 Qxg5 15.Ne3 f5 16.O-O f4 17.Nc2 Bf5

**14…Nxc3** · Mistake · 82% → 65%

> 14…f5 was better: it kicks the knight off e4 first (15.Ng3 f4 16.Nge4).

After the move: 14…Nxc3 15.bxc3 f5 16.Ng3 h5 17.h4 Be6 18.c4 Rf7  
Stockfish's line: 14…f5 15.Ng3 f4 16.Nge4 f3 17.g3 b4 18.Nb1

**15…Qd5** · Inaccuracy · 64% → 57%

> 15…f5 was better: it kicks the knight off e4 first (16.Ng3 h5 17.h4).

After the move: 15…Qd5 16.O-O f5 17.c4 Qd8 18.Ng3 f4 19.Ne4 f3  
Stockfish's line: 15…f5 16.Ng3 h5 17.h4 Be6 18.Qe2 Re8 19.Rc1

**21.Nc5** · Mistake · 43% → 30%

> 21.Rad1 was better: it chases the rook off d3 first (21…Rd7 22.Nc5 Re7).

After the move: 21.Nc5 Rd5 22.Ne4 f6 23.Rad1 Bxe4 24.fxe4 Rxd1 25.Rxd1  
Stockfish's line: 21.Rad1 Rd7 22.Nc5 Re7 23.Rf2 h5 24.Rd6 Rc7

**22.Nxb7** · Blunder · 32% → 10%

> After 22…Bc8 23.Rfc1 Bxb7, you've given your knight for a pawn. 22.Ne4 was much better: it takes your knight out of danger.

After the move: 22.Nxb7 Bc8 23.Rfc1 Bxb7 24.Rc7 Bc8 25.a4 g6 26.a5  
Stockfish's line: 22.Ne4 f6 23.Ng3 Bd7 24.Rad1 Rxd1 25.Rxd1 Bc6

**22…Ra7** · Blunder · 90% → 50%

> You missed 22…Bc8: it wins the knight (23.Rfc1 Bxb7).

After the move: 22…Ra7 23.Rfd1 Rxd1+ 24.Rxd1 Kf8 25.Nd6 Rd7 26.Kf2 Be6  
Stockfish's line: 22…Bc8 23.Rfc1 Bxb7 24.Rc7 Bc8 25.a4 g6 26.a5

**35…Rxa5** · Blunder · 47% → 10%

> This trades the last pieces, and the ending with only kings and pawns is lost. 35…Ka6 was much better: it keeps the pieces on.

After the move: 35…Rxa5 36.Rxa5+ Kxa5 37.Ke6 h5 38.h3 hxg4 39.hxg4 Kb6  
Stockfish's line: 35…Ka6 36.Ke6 Rb7 37.Ra3 Rb4 38.Kf7 Rb7+ 39.Kg8

**37.g5** · Blunder · 90% → 53%

> You missed 37.Ke6: it forks the pawn and the pawn and wins two pawns (37…Kb6 38.Kf7 Kc5 39.Kxg7 Kd4 40.Kxf6).

After the move: 37.g5 fxg5 38.Kxe5 Kb4 39.Ke6 Kc5 40.Kf5 Kd6 41.Kxg5  
Stockfish's line: 37.Ke6 Kb6 38.Kf7 Kc5 39.Kxg7 Kd4 40.Kxf6 Ke3

**45…g5** · Blunder · 50% → 8%

> 45…Ke7 was much better: it doesn't give your opponent a passed pawn on f5.

After the move: 45…g5 46.hxg5+ Kxg5 47.Ke5 Kg4 48.f6 Kf3 49.f7 Ke3  
Stockfish's line: 45…Ke7 46.Ke3 Kf7 47.Kf3 Ke7 48.Ke4 Kf7

**46.fxg6** · Blunder · 92% → 50%

> 46.hxg5+ was much better: it gives you a passed pawn on f5.

After the move: 46.fxg6 Kxg6 47.Ke5 Kg7 48.Kf5 Kh6 49.Ke6 Kg6  
Stockfish's line: 46.hxg5+ Kxg5 47.Ke5 Kg4 48.f6 Kf3 49.f7 Ke3

## Game 8: Bishop's Opening: Ponziani Gambit (White 1100, Black 898)

**3…Nxe4** · Mistake · 51% → 41%

> You missed 3…exd4: it wins a pawn.

After the move: 3…Nxe4 4.dxe5 c6 5.Qe2 Nc5 6.a3 Be7 7.Nf3 O-O  
Stockfish's line: 3…exd4 4.Nf3 Nxe4 5.Qxd4 Nf6 6.Nc3 Be7 7.Bg5

**4…Bb4+** · Mistake · 41% → 27%

> After 5.c3 Bf8 6.Bxf7+ Kxf7 7.Qd5+ Ke8 8.Qxe4, you lose a pawn. 4…c6 was better: nothing is lost there (4…c6 5.Qe2 Nc5 6.a3).

After the move: 4…Bb4+ 5.c3 Bf8 6.Bxf7+ Kxf7 7.Qd5+ Ke8 8.Qxe4 Na6  
Stockfish's line: 4…c6 5.Qe2 Nc5 6.a3 Be7 7.Nf3 O-O 8.Be3

**5…Nc5** · Blunder · 27% → 5%

> After 6.cxb4, you lose your bishop. 5…Bf8 was much better: it moves your bishop out of danger first.

After the move: 5…Nc5 6.cxb4 d5 7.exd6 Ne6 8.Nf3 Qxd6 9.O-O Qxb4  
Stockfish's line: 5…Bf8 6.Bxf7+ Kxf7 7.Qd5+ Ke8 8.Qxe4 Qe7 9.Nf3

**7.a3** · Mistake · 94% → 80%

> You missed 7.cxb4: it wins the bishop.

After the move: 7.a3 c6 8.Qd1 Ba5 9.b4 d5 10.Be2 Nbd7 11.Nf3  
Stockfish's line: 7.cxb4 Na4 8.Bb3 Nb6 9.Qd3 d6 10.Ne2 Nc6

**8.Qf3** · Inaccuracy · 79% → 73%

> A small slip, and you're still clearly better. Stockfish prefers 8.Qd1 (then 8…Ba5 9.b4 d5 10.Be2 Nbd7).

After the move: 8.Qf3 Ba5 9.b4 d5 10.exd6 Qh4 11.Nd2 Nbd7 12.Qe3  
Stockfish's line: 8.Qd1 Ba5 9.b4 d5 10.Be2 Nbd7 11.Nf3 Bc7

**9.Ba2** · Blunder · 73% → 33%

> 9.exd6 was much better: it keeps the d-file next to your king closed and gives you a passed pawn on d6.

After the move: 9.Ba2 Nbd7 10.axb4 Nxe5 11.Qe3 Ncd3+ 12.Kf1 Re8 13.Ne2  
Stockfish's line: 9.exd6 Ba5 10.b4 Qh4 11.Qe2 Bg4 12.Qe7 Qh5

**10…Bb6** · Blunder · 63% → 25%

> After 11.bxc5, you lose your knight. 10…Nbd7 was much better: the knight covers c5, so that doesn't work.

After the move: 10…Bb6 11.bxc5 Bc7 12.Ne2 Nd7 13.Bf4 Nxe5 14.Qg3 Re8  
Stockfish's line: 10…Nbd7 11.bxc5 Nxe5 12.Qg3 b6 13.Ne2 Ba6 14.O-O

**12.Be3** · Mistake · 77% → 65%

> Stockfish prefers 12.Qg3 (then 12…f6 13.Be3 Bxe3 14.Qxe3 fxe5).

After the move: 12.Be3 Nd7 13.Bxc5 Nxc5 14.Nd2 Re8 15.Ne2 Qg5 16.Qg3  
Stockfish's line: 12.Qg3 f6 13.Be3 Bxe3 14.Qxe3 fxe5 15.Nd2 Nd7

**12…Qb6** · Mistake · 35% → 17%

> 12…Nd7 was better: it develops another piece.

After the move: 12…Qb6 13.Bxc5 Qxc5 14.Qe3 Qxe3+ 15.fxe3 Re8 16.Nf3 Bg4  
Stockfish's line: 12…Nd7 13.Bxc5 Nxc5 14.Nd2 Re8 15.Ne2 Qg5 16.Qg3

**13.Nh3** · Blunder · 83% → 51%

> 13.Bxc5 was much better: it trades bishops.

After the move: 13.Nh3 Bxe3 14.fxe3 Bxh3 15.gxh3 Nd7 16.O-O Rae8 17.Nd2  
Stockfish's line: 13.Bxc5 Qxc5 14.Qe3 Qxe3+ 15.fxe3 Re8 16.Nf3 Bg4

**14.Qxe3** · Mistake · 51% → 36%

> After 14…Qb2 15.O-O Qxa1 16.Qd2 Bxh3, you lose your rook. 14.fxe3 was better: it wins the bishop (14…Bxh3 15.gxh3).

After the move: 14.Qxe3 Qb2 15.O-O Qxa1 16.Qd2 Bxh3 17.a4 Bf5 18.Na3  
Stockfish's line: 14.fxe3 Bxh3 15.gxh3 Nd7 16.O-O Rae8 17.Nd2 Rxe5

**15.Qd3** · Blunder · 36% → 12%

> After 15…Bxh3 16.Nd2 Bxg2 17.Rg1 Qxa1+, you lose your rook, knight and a pawn. 15.O-O was much better: the king covers g2, so that doesn't work.

After the move: 15.Qd3 Bxh3 16.Nd2 Bxg2 17.Rg1 Qxa1+ 18.Bb1 g6 19.Rxg2  
Stockfish's line: 15.O-O Qxa1 16.Qd2 Bxh3 17.a4 Bf5 18.Na3 Qxf1+

**15…Qxa1** · Inaccuracy · 88% → 82%

> 15…Qxa1 lets White play 16.Ng5. If you take the bishop (16…Qxa2), 17.Qxh7 is mate. 15…Bxh3 was better: it wins the rook, knight and a pawn (16.Nd2 Bxg2 17.Rg1 Qxa1+).

After the move: 15…Qxa1 16.Ng5 g6 17.Qd2 Nd7 18.O-O Nxe5 19.f4 Nd3  
Stockfish's line: 15…Bxh3 16.Nd2 Bxg2 17.Rg1 Qxa1+ 18.Bb1 g6 19.Rxg2

**16…Qxa2** · Blunder · 82% → 0%

> This allows mate in 1: 17.Qxh7#. 16…g6 was much better: it avoids the mate.

After the move: 16…Qxa2 17.Qxh7#  
Stockfish's line: 16…g6 17.Qd2 Nd7 18.O-O Nxe5 19.f4 Nd3 20.f5

## Game 9: Queen's Gambit Accepted: Central Variation, Alekhine System (White 1630, Black 1392)

**4…e6** · Inaccuracy · 51% → 45%

> White was already threatening 5.Bxc4. 4…e6 doesn't deal with it: after 5.Bxc4, you lose a pawn. 4…e5 was better: nothing is lost there (4…e5 5.Nf3 exd4 6.Nxd4).

After the move: 4…e6 5.Bxc4 c5 6.d5 exd5 7.exd5 a6 8.Bf4 b5  
Stockfish's line: 4…e5 5.Nf3 exd4 6.Nxd4 Bc5 7.Be3 O-O 8.f3

**5…Bd6** · Blunder · 45% → 8%

> 6.e5 forks your bishop and your knight: after 6…Bxe5 7.dxe5 Qxd1+ 8.Nxd1, you've given your bishop for a pawn. 5…c5 was much better: nothing is lost there (5…c5 6.d5 exd5 7.exd5).

After the move: 5…Bd6 6.e5 Bxe5 7.dxe5 Qxd1+ 8.Nxd1 Nd5 9.Ne3 O-O  
Stockfish's line: 5…c5 6.d5 exd5 7.exd5 a6 8.Bg5 Be7 9.Nf3

**9…Bxf2+** · Inaccuracy · 9% → 4%

> Taking on f2 looked free, but the king on e1 defends it: after 10.Kxf2, you've given your bishop for a pawn. 9…Bxc3+ was better: it wins a pawn (10.bxc3 Qxd1+ 11.Kxd1 Rxg7).

After the move: 9…Bxf2+ 10.Kxf2 Qe7 11.Bg5 f6 12.Bh6 Qc5+ 13.Qd4 Qxd4+  
Stockfish's line: 9…Bxc3+ 10.bxc3 Qxd1+ 11.Kxd1 Rxg7 12.g3 f6 13.Ke1

**16…f5** · Blunder · 4% → 0%

> This allows mate in 2: 17.Rd8+ Kf7 18.Rf8#. 16…Bxe6 was much better: it takes the knight, and there's no mate.

After the move: 16…f5 17.Rd8+ Kf7 18.Rf8#  
Stockfish's line: 16…Bxe6 17.Bxe6 Kf8 18.Bf5 Re8 19.Bxg6 hxg6 20.Bg3

**22…Kh7** · Blunder · 0% → 0%

> This allows mate in 1: 23.Rh8#. 22…Bd7 was much better: it avoids the mate.

After the move: 22…Kh7 23.Rh8#  
Stockfish's line: 22…Bd7 23.Rxa8 g5 24.Nd5 Kg6 25.Rf8 Bb5 26.Ne7+

## Game 10: Queen's Pawn Game: Accelerated London System (White 1511, Black 1428)

**5…Qd7** · Mistake · 48% → 36%

> White was already threatening 6.Bxf5. 5…Qd7 doesn't deal with it: after 6.Bxf5 Qxf5 7.Bxc7, you lose a pawn. 5…Bxd3 was better: it trades on d3 first, so your bishop on f5 can't be taken.

After the move: 5…Qd7 6.Bxf5 Qxf5 7.Bxc7 Rc8 8.Bg3 h5 9.h4 e6  
Stockfish's line: 5…Bxd3 6.Qxd3 e6 7.Ne2 Bd6 8.O-O Nge7 9.Nd2

**6.Nf3** · Mistake · 64% → 53%

> You missed 6.Bxf5: it wins a pawn (6…Qxf5 7.Bxc7).

After the move: 6.Nf3 e6 7.Bxf5 exf5 8.Nbd2 Be7 9.Qb3 O-O-O 10.O-O  
Stockfish's line: 6.Bxf5 Qxf5 7.Bxc7 Rc8 8.Bg3 h5 9.h4 e6

**6…f6** · Mistake · 47% → 29%

> White was already threatening 7.Bxf5. 6…f6 doesn't deal with it: after 7.Bxf5 Qxf5 8.Bxc7, you lose a pawn. 6…e6 was better: the pawn covers f5, so that doesn't work.

After the move: 6…f6 7.Bxf5 Qxf5 8.Bxc7 Qd7 9.Bg3 e6 10.Nbd2 Nh6  
Stockfish's line: 6…e6 7.Bxf5 exf5 8.Nbd2 Be7 9.Qb3 O-O-O 10.O-O

**8.Nbd2** · Blunder · 71% → 50%

> You missed 8.Bxc7: it wins a pawn.

After the move: 8.Nbd2 e5 9.Bg3 h5 10.dxe5 fxe5 11.Qa4 O-O-O 12.b4  
Stockfish's line: 8.Bxc7 Qd7 9.Bb6 e6 10.O-O Bd6 11.c4 Nge7

**8…g5** · Mistake · 50% → 30%

> White was already threatening 9.Bxc7. 8…g5 doesn't deal with it: after 9.Bxc7, you lose a pawn. 8…e5 was better: it kicks the bishop off f4 first (9.Bg3 h5 10.dxe5).

After the move: 8…g5 9.Bxc7 Qd7 10.Bb6 e6 11.Nb3 g4 12.Nfd2 h5  
Stockfish's line: 8…e5 9.Bg3 h5 10.dxe5 fxe5 11.Qa4 O-O-O 12.b4

**9.Bg3** · Mistake · 70% → 57%

> You missed 9.Bxc7: it wins a pawn.

After the move: 9.Bg3 e5 10.dxe5 fxe5 11.c4 d4 12.exd4 exd4 13.Qe2+  
Stockfish's line: 9.Bxc7 Qd7 10.Bb6 e6 11.Nb3 g4 12.Nfd2 h5

**9…h5** · Inaccuracy · 43% → 35%

> After 10.Bxc7, you lose a pawn. 9…e5 was better: it blocks the bishop's line to your pawn on c7 and takes space in the center.

After the move: 9…h5 10.Bxc7 Qd7 11.Bb6 e6 12.h4 g4 13.Ng1 Nce7  
Stockfish's line: 9…e5 10.dxe5 fxe5 11.c4 d4 12.exd4 exd4 13.Qe2+

**10.h3** · Mistake · 65% → 51%

> 10.Bxc7 was better: it takes the pawn on c7.

After the move: 10.h3 e5 11.h4 e4 12.Ng1 O-O-O 13.hxg5 Qg6 14.gxf6  
Stockfish's line: 10.Bxc7 Qd7 11.Bb6 e6 12.h4 g4 13.Ng1 Nce7

**10…g4** · Blunder · 49% → 25%

> 10…g4 offers the pawn to open lines at White's king, but 11.hxg4 just takes it, and the attack isn't worth the pawn. 10…e5 was much better: it blocks the bishop's line to your pawn on c7 and takes space in the center.

After the move: 10…g4 11.hxg4 Qxg4 12.Bxc7 Rc8 13.Bg3 e6 14.Rh4 Qg6  
Stockfish's line: 10…e5 11.h4 e4 12.Ng1 O-O-O 13.hxg5 Qg6 14.gxf6

**12.Qb3** · Blunder · 78% → 56%

> You missed 12.Bxc7: it wins a pawn.

After the move: 12.Qb3 O-O-O 13.O-O-O e6 14.Rh3 Nge7 15.Rdh1 Nf5 16.Qd1  
Stockfish's line: 12.Bxc7 Qd7 13.Bg3 e6 14.Nh4 Qf7 15.c4 Nge7

**13…e5** · Blunder · 45% → 23%

> White was already threatening 14.cxd5. 13…e5 doesn't deal with it: after 14.cxd5, you lose a pawn. 13…e6 was much better: the pawn covers d5, so that doesn't work.

After the move: 13…e5 14.cxd5 Na5 15.Qc2 Rxd5 16.dxe5 Nc6 17.Qb3 Qd7  
Stockfish's line: 13…e6 14.cxd5 exd5 15.Rc1 Nh6 16.Nh4 Nf5 17.Nxf5

**14.dxe5** · Mistake · 77% → 64%

> 14.cxd5 was better: it keeps the d-file next to your king closed.

After the move: 14.dxe5 d4 15.exd4 Nxd4 16.Nxd4 Qxd4 17.Nf3 Qe4+ 18.Kf1  
Stockfish's line: 14.cxd5 Na5 15.Qc2 Rxd5 16.dxe5 Nc6 17.Qb3 Qd7

**16…Nxe5** · Mistake · 21% → 6%

> Taking on e5 looked free, but the knight on f3 defends it: after 17.Nfxe5 fxe5 18.Nxe5 Qg7 19.Qxb4, you lose your bishop. Stockfish prefers 16…Nh6 (then 17.exf6 Qf5 18.Rc1 Ng4 19.Rh3).

After the move: 16…Nxe5 17.Nfxe5 fxe5 18.Nxe5 Qg7 19.Qxb4 Rd5 20.Rc1 Ne7  
Stockfish's line: 16…Nh6 17.exf6 Qf5 18.Rc1 Ng4 19.Rh3 Rd3 20.Qc2

**19.Rc1** · Inaccuracy · 93% → 84%

> You missed 19.Rh4: it skewers the queen, winning the bishop behind it and wins Black's queen for a rook (19…Ba5 20.Rxg4 hxg4).

After the move: 19.Rc1 Bd6 20.Qc2 Re7 21.Rh4 Qd7 22.Bxd6 Qxd6 23.Qf5+  
Stockfish's line: 19.Rh4 Ba5 20.Rxg4 hxg4 21.Nh2 Nh6 22.Qa4 Rhd7

**21.Qxg8+** · Blunder · 86% → 5%

> Taking on g8 looked free, but the queen on g4 defends it: after 21…Qxg8, you've given your queen for a knight. 21.Rh4 was much better: it chases the queen off g4 first (21…Qg6 22.Rb4 Rd3).

After the move: 21.Qxg8+ Qxg8 22.b3 Qg7 23.Rb1 Qg6 24.Re1 Rg7 25.g3  
Stockfish's line: 21.Rh4 Qg6 22.Rb4 Rd3 23.Qc2 Rd6 24.Qxg6 Rxg6

## Game 11: Ruy Lopez: Alapin Defense (White 1265, Black 423)

**4.a3** · Inaccuracy · 60% → 52%

> 4.c3 was better: it kicks the bishop off b4 first (4…Ba5 5.Bxc6 dxc6).

After the move: 4.a3 Ba5 5.Bxc6 bxc6 6.b4 Bb6 7.Bb2 d6 8.O-O  
Stockfish's line: 4.c3 Ba5 5.Bxc6 dxc6 6.a4 a6 7.O-O Bg4

**4…Nf6** · Blunder · 48% → 6%

> White was already threatening 5.axb4. 4…Nf6 doesn't deal with it: after 5.axb4 Nxb4 6.Nxe5, you lose your bishop. 4…Ba5 was much better: it moves your bishop out of danger first.

After the move: 4…Nf6 5.axb4 Nxb4 6.Nxe5 O-O 7.O-O Nxe4 8.d3 Ng5  
Stockfish's line: 4…Ba5 5.Bxc6 bxc6 6.b4 Bb6 7.Bb2 d6 8.O-O

**25…Ne5** · Blunder · 1% → 0%

> This allows mate in 8, starting with 26.Qxe8+. 25…Kg7 was much better: the king covers f7 and f8 and g8, and there's no mate.

After the move: 25…Ne5 26.Qxe8+ Kg7 27.Bxf7 Nxf7 28.Qf8+ Kg6 29.Qg8+ Kh6  
Stockfish's line: 25…Kg7 26.Ra1 Kg6 27.Kf1 Re7 28.Bxe7 Qxe7 29.Qc7

## Game 12: Italian Game (White 1486, Black 1545)

**3…f6** · Mistake · 49% → 33%

> 3…Bc5 was better: it develops another piece.

After the move: 3…f6 4.d4 exd4 5.O-O Bc5 6.c3 d3 7.b4 Bb6  
Stockfish's line: 3…Bc5 4.c3 Nf6 5.d3 d6 6.b4 Bb6 7.O-O

**4.d3** · Inaccuracy · 67% → 59%

> 4.d4 was better: it takes space in the center.

After the move: 4.d3 Nge7 5.d4 exd4 6.Nxd4 Nxd4 7.Qxd4 Nc6 8.Qe3  
Stockfish's line: 4.d4 exd4 5.O-O Bc5 6.c3 d3 7.b4 Bb6

**5.Be3** · Inaccuracy · 60% → 53%

> 5.c3 was better: it avoids doubled pawns on the e-file (5.Be3 Bxe3 6.fxe3 Nge7).

After the move: 5.Be3 Bxe3 6.fxe3 Nge7 7.d4 d5 8.exd5 Nxd5 9.Bxd5  
Stockfish's line: 5.c3 a6 6.a4 Ba7 7.O-O d6 8.Na3 Bg4

**5…Nd4** · Blunder · 47% → 11%

> After 6.Nxe5 d5 7.Qh5+ g6 8.Nxg6, you lose two pawns, and your king loses its pawn cover. 5…Bxe3 was much better: it keeps the e-file in front of your king closed.

After the move: 5…Nd4 6.Nxe5 d5 7.Qh5+ g6 8.Nxg6 Bg4 9.Qxg4 Nxc2+  
Stockfish's line: 5…Bxe3 6.fxe3 Nge7 7.d4 d5 8.exd5 Nxd5 9.Bxd5

**6.Nxd4** · Inaccuracy · 89% → 79%

> You missed 6.Nxe5: it wins the bishop and a pawn (6…d5 7.Qh5+ g6 8.Nxg6 Bg4 9.Qxg4 Nxc2+).

After the move: 6.Nxd4 Bxd4 7.Bxd4 exd4 8.Qh5+ g6 9.Qd5 Qe7 10.O-O  
Stockfish's line: 6.Nxe5 d5 7.Qh5+ g6 8.Nxg6 Bg4 9.Qxg4 Nxc2+

**8.c3** · Mistake · 79% → 69%

> You missed 8.Qh5+: it wins a pawn (8…g6 9.Qd5 Qe7 10.O-O Nh6 11.Qxd4).

After the move: 8.c3 Ne7 9.O-O c6 10.Qh5+ Ng6 11.Nd2 b5 12.Bb3  
Stockfish's line: 8.Qh5+ g6 9.Qd5 Qe7 10.O-O Nh6 11.Qxd4 d6

**10.h3** · Inaccuracy · 73% → 67%

> 10.d4 was better: it takes space in the center.

After the move: 10.h3 c6 11.O-O Qe7 12.d4 Nh6 13.Re1 Nf7 14.Nd5  
Stockfish's line: 10.d4 g6 11.O-O Nh6 12.e5 dxe5 13.dxe5 Qxd1

**11…Be6** · Mistake · 31% → 15%

> After 12.Qb3 Bxc4 13.Qxb7 Rd8 14.dxc4, you lose a pawn. 11…c6 was better: it wins White's knight for a pawn (12.d4 Nh6 13.Re1 Nf7 14.Nd5 cxd5 15.exd5).

After the move: 11…Be6 12.Qb3 Bxc4 13.Qxb7 Rd8 14.dxc4 c5 15.Qb5+ Kf7  
Stockfish's line: 11…c6 12.d4 Nh6 13.Re1 Nf7 14.Nd5 cxd5 15.exd5

**12.Bxe6** · Mistake · 85% → 65%

> You missed 12.Qb3: it wins a pawn (12…Bxc4 13.Qxb7 Rd8 14.dxc4).

After the move: 12.Bxe6 Qxe6 13.Rc1 c6 14.d4 Qd7 15.d5 Nh6 16.Ne2  
Stockfish's line: 12.Qb3 Bxc4 13.Qxb7 Rd8 14.dxc4 c5 15.Qb5+ Kf7

**13.Qf3** · Inaccuracy · 67% → 59%

> 13.Nd5 was better: it threatens 14.Nxc7+, attacking the rook, the king and the queen at once.

After the move: 13.Qf3 Nh6 14.Nd5 Qf7 15.d4 O-O 16.Nf4 c6 17.Rfe1  
Stockfish's line: 13.Nd5 Qd7 14.Qh5+ g6 15.Qf3 Qf7 16.d4 c6

**13…Ne7** · Inaccuracy · 41% → 34%

> After 14.Qh5+ Qf7 15.Qb5+ c6 16.Qxb7, you lose a pawn. 13…Nh6 was better: nothing is lost there (13…Nh6 14.Nd5 Qf7 15.d4).

After the move: 13…Ne7 14.Qh5+ Qf7 15.Qb5+ c6 16.Qxb7 O-O 17.Qc7 Rfd8  
Stockfish's line: 13…Nh6 14.Nd5 Qf7 15.d4 O-O 16.Nf4 c6 17.Rfe1

**14.a4** · Mistake · 66% → 53%

> You missed 14.Qh5+: it wins a pawn (14…Qf7 15.Qb5+ c6 16.Qxb7).

After the move: 14.a4 Qd7 15.Qh5+ Ng6 16.f4 O-O 17.Qd5+ Kh8 18.Qxb7  
Stockfish's line: 14.Qh5+ Qf7 15.Qb5+ c6 16.Qxb7 O-O 17.Qc7 Rfd8

**17.Rac1** · Inaccuracy · 56% → 51%

> 17.Rfe1 was better: it puts your rook on the open e-file.

After the move: 17.Rac1 Rae8 18.a5 Re7 19.Rfe1 Rxe1+ 20.Rxe1 Re8 21.Rxe8+  
Stockfish's line: 17.Rfe1 a5 18.Rac1 Qd7 19.Re6

**17…Rac8** · Inaccuracy · 49% → 44%

> 17…Rae8 was better: it puts your rook on the open e-file.

After the move: 17…Rac8 18.Rfe1 Qd7 19.b3 c6 20.Re6 cxd5 21.Rce1 Rc1  
Stockfish's line: 17…Rae8 18.a5 Re7 19.Rfe1 Rxe1+ 20.Rxe1 Re8 21.Rxe8+

**20.a5** · Inaccuracy · 51% → 41%

> After 20…Qxd5 21.Qg4 f5 22.Qh4 Qxb5 23.Rxc7 Rxc7, you lose your rook and a pawn. 20.d4 was better: it attacks the rook on e5.

After the move: 20.a5 Qxd5 21.Qg4 f5 22.Qh4 Qxb5 23.Rxc7 Rxc7 24.Qd8+  
Stockfish's line: 20.d4 Rxd5 21.Rfe1 c5 22.Re4 h6 23.Rce1 Rc7

**20…Rxd5** · Inaccuracy · 59% → 51%

> You missed 20…Qxd5: it wins the rook and a pawn (21.Qg4 f5 22.Qh4 Qxb5 23.Rxc7 Rxc7).

After the move: 20…Rxd5 21.a6 Rxb5 22.axb7 Rb8 23.Rb1 Rb6 24.Qf5 h5  
Stockfish's line: 20…Qxd5 21.Qg4 f5 22.Qh4 Qxb5 23.Rxc7 Rxc7 24.Qd8+

**21.b6** · Inaccuracy · 49% → 41%

> 21.a6 was better: it threatens 22.axb7, winning the pawn.

After the move: 21.b6 axb6 22.axb6 c6 23.Rfe1 Re8 24.Qg3 Rxe1+ 25.Rxe1  
Stockfish's line: 21.a6 Rxb5 22.axb7 Rb8 23.Rb1 Rb6 24.Qf5 h5

**23…Rb5** · Inaccuracy · 62% → 54%

> 23…Re8 was better: it puts your rook on the open e-file.

After the move: 23…Rb5 24.Qf4 Rxb6 25.Qxd6 Re8 26.Re4 h5 27.Rce1 Rxe4  
Stockfish's line: 23…Re8 24.Qf4 Rde5 25.Rxe5 dxe5 26.Qa4 Rd8 27.Ra1

**27.Qf4** · Blunder · 39% → 17%

> After 27…Qxd3, you lose a pawn. 27.Qh5 was much better: it doesn't give your opponent a passed pawn on c6.

After the move: 27.Qf4 Qxd3 28.Kh2 Qd5 29.Ra7 c5 30.Qa4 Kf7 31.Qc2  
Stockfish's line: 27.Qh5 g6 28.Qg4 Qb2 29.Rf1 f5 30.Qf4 Re6

**27…Qb2** · Mistake · 83% → 68%

> You missed 27…Qxd3: it wins a pawn.

After the move: 27…Qb2 28.Rd1 Re6 29.Qg4 Re7 30.Qf4 Qe2 31.Qa4 Kf7  
Stockfish's line: 27…Qxd3 28.Kh2 Qd5 29.Ra7 c5 30.Qa4 Kf7 31.Qc2

**28…Qxb6** · Inaccuracy · 71% → 65%

> 28…Qb3 was better: it attacks the rook on d1.

After the move: 28…Qxb6 29.Qxd6 Qb3 30.Rc1 h6 31.d4 Qb2 32.Rf1 Kf7  
Stockfish's line: 28…Qb3 29.Qc4+ Qxc4 30.dxc4 Rd8 31.f4 Kf7 32.f5

**31…Rd8** · Inaccuracy · 61% → 55%

> 31…Qb3 was better: it keeps your pieces active (42 moves instead of 27) and puts your rook on the open e-file.

After the move: 31…Rd8 32.Qe7 h6 33.Re1 Rd5 34.Re3 Kh7 35.Qf7 Rg5  
Stockfish's line: 31…Qb3 32.Ra1 h6 33.Qc7 Qb2 34.Rd1 Qb4 35.Rf1

**33.Rd1** · Inaccuracy · 47% → 40%

> 33.Re1 was better: it puts your rook on the open e-file.

After the move: 33.Rd1 h6 34.Qe4 Kg8 35.Qe6+ Kf8 36.Re1 Qc7 37.Qe4  
Stockfish's line: 33.Re1 Qb4 34.Qe7 Qxe7 35.Rxe7 Rb8 36.Rc7 Kg8

**33…Qa7** · Inaccuracy · 60% → 52%

> 33…h6 was better: it avoids an isolated pawn on c6 (33…Qa7 34.Re1 h6 35.Qf7 Qxd4 36.Qxb7).

After the move: 33…Qa7 34.Re1 h6 35.Qf7 Qxd4 36.Qxb7 Qd2 37.Re3 c5  
Stockfish's line: 33…h6 34.Qe4 Kg8 35.Qe6+ Kf8 36.Re1 Qc7 37.Qe4

**35.Rxd5** · Mistake · 48% → 37%

> 35.Qf7 was better: it puts your rook on the half-open d-file (35.Qf7 Qa5 36.Qxb7 d4).

After the move: 35.Rxd5 Qb8 36.Rxd8+ Qxd8 37.Qb3 Qd7 38.h4 b5 39.Qf3  
Stockfish's line: 35.Qf7 Qa5 36.Qxb7 d4 37.Qe7 h6 38.Rd3 Qd5

**35…Rxd5** · Blunder · 63% → 0%

> This allows a back-rank mate in 1: 36.Qe8#. 35…Qb8 was much better: it avoids the mate.

After the move: 35…Rxd5 36.Qe8#  
Stockfish's line: 35…Qb8 36.Rxd8+ Qxd8 37.Qb3 Qd7 38.h4 b5 39.Qf3

## Game 13: Bishop's Opening: Boi Variation (White 1183, Black 1497)

**9…Ng4** · Blunder · 47% → 17%

> 9…d6 was much better: it opens the way for a bishop.

After the move: 9…Ng4 10.Nd5 Rb8 11.Nxc7+ Kd8 12.Nb5 Bxf2+ 13.Ke2 Bc5  
Stockfish's line: 9…d6 10.a4 Be6 11.Nd5 Bxd5 12.exd5 Bc5 13.c3

**10.O-O** · Blunder · 83% → 59%

> 10.Nd5 was much better: it threatens 11.Nxc7+, attacking the rook and the king at once.

After the move: 10.O-O c6 11.Ne2 Bc5 12.h3 Nf6 13.Bg5 Ng8 14.c3  
Stockfish's line: 10.Nd5 Rb8 11.Nxc7+ Kd8 12.Nb5 Bxf2+ 13.Ke2 Bc5

**10…d6** · Mistake · 41% → 28%

> White was already threatening 11.Nd5. 10…d6 doesn't deal with it: after 11.Nd5 Kd7 12.h3 c6 13.hxg4 cxd5 14.Bxd5, you lose a pawn. 10…c6 was better: the pawn covers d5, so that doesn't work.

After the move: 10…d6 11.Nd5 Kd7 12.h3 c6 13.hxg4 cxd5 14.Bxd5 Ke7  
Stockfish's line: 10…c6 11.Ne2 Bc5 12.h3 Nf6 13.Bg5 Ng8 14.c3

**11…Bb6** · Mistake · 25% → 10%

> After 12.h3 h5 13.Nxb6 axb6 14.hxg4, you lose your knight. 11…Kd7 was better: it wins White's rook and a pawn for a bishop (12.c3 Bxf2+ 13.Rxf2 Nxf2).

After the move: 11…Bb6 12.h3 h5 13.Nxb6 axb6 14.hxg4 b5 15.Bb3 hxg4  
Stockfish's line: 11…Kd7 12.c3 Bxf2+ 13.Rxf2 Nxf2 14.Nf6+ Ke7 15.Bg5

**12.Nxb6** · Mistake · 90% → 71%

> You missed 12.h3: it wins the knight (12…h5 13.Nxb6 axb6 14.hxg4).

After the move: 12.Nxb6 axb6 13.h3 Nf6 14.f4 Nd7 15.f5 b5 16.Bxb5  
Stockfish's line: 12.h3 h5 13.Nxb6 axb6 14.hxg4 b5 15.Bb3 hxg4

**14.Bg5** · Mistake · 72% → 52%

> You missed 14.f4: it wins a pawn (14…Nd7 15.f5 b5 16.Bxb5).

After the move: 14.Bg5 Nh5 15.Bh6 g5 16.Bxg5 Bxh3 17.Bd2 Rg8 18.Kh2  
Stockfish's line: 14.f4 Nd7 15.f5 b5 16.Bxb5 Ke7 17.fxg6 hxg6

**14…Ke7** · Blunder · 48% → 10%

> After 15.f4 h6 16.Bxf6+ Kxf6 17.fxe5+ Kxe5 18.Rxf7, you lose a pawn. 14…Nh5 was much better: it moves your knight out of danger first.

After the move: 14…Ke7 15.f4 h6 16.Bxf6+ Kxf6 17.fxe5+ Kxe5 18.Rxf7 b5  
Stockfish's line: 14…Nh5 15.Bh6 g5 16.Bxg5 Bxh3 17.Bd2 Rg8 18.Kh2

**15.Rad1** · Mistake · 90% → 70%

> After 15…b5 16.f4 bxc4 17.fxe5, you've given your bishop for a pawn. 15.f4 was better: it wins a pawn (15…h6 16.Bxf6+ Kxf6 17.fxe5+ Kxe5 18.Rxf7).

After the move: 15.Rad1 b5 16.f4 bxc4 17.fxe5 Re8 18.exd6+ cxd6 19.Bxf6+  
Stockfish's line: 15.f4 h6 16.Bxf6+ Kxf6 17.fxe5+ Kxe5 18.Rxf7 b5

**17.d4** · Blunder · 73% → 49%

> After 17…Ra4 18.b3 Rxa2 19.f4 exd4, you lose two pawns, and your king loses its pawn cover. 17.f4 was much better: it wins a pawn (17…Be6 18.fxe5+).

After the move: 17.d4 Ra4 18.b3 Rxa2 19.f4 exd4 20.e5+ Kg7 21.exd6  
Stockfish's line: 17.f4 Be6 18.fxe5+ Ke7 19.exd6+ Kxd6 20.Bxe6 Kxe6

**20.Rfe1** · Mistake · 52% → 32%

> Black was already threatening 20…Rxa2. 20.Rfe1 doesn't deal with it: after 20…Rxa2, you lose a pawn. 20.a3 was better: it moves your pawn out of the way.

After the move: 20.Rfe1 Rxa2 21.f4+ Ke6 22.Rb1 Rha8 23.Kf2 R8a4 24.Re2  
Stockfish's line: 20.a3 Ra5 21.f3 Ke6 22.Rd2 h5 23.Kf2 g5

**23.Rdd1** · Mistake · 24% → 14%

> Black was already threatening 23…R8a4. 23.Rdd1 doesn't deal with it: after 23…R8a4 24.Rd2 Rxe4, you lose a pawn. 23.f4 was better: nothing is lost there (23.f4 Ra1 24.Rdd1 Rxb1).

After the move: 23.Rdd1 R8a4 24.Rd2 Rxe4 25.f3 Re5 26.Kf2 b5 27.c3  
Stockfish's line: 23.f4 Ra1 24.Rdd1 Rxb1 25.Rxb1 Ra4 26.Re1 b5

**28.Ke1** · Blunder · 7% → 0%

> This allows mate in 1: 28…Rae2#. 28.Kg1 was much better: it avoids the mate.

After the move: 28.Ke1 Rae2#  
Stockfish's line: 28.Kg1 Rxf3 29.b4 Rg3+ 30.Kh1 Kd7 31.c5 Re2

## Game 14: Italian Game: Giuoco Piano (White 1647, Black 1678)

**17.Rac1** · Blunder · 51% → 13%

> Black was already threatening 17…b5, which forks your knight and your bishop. 17.Rac1 doesn't deal with it: after 17…b5 18.Bb3 bxa4 19.Bxa4, you've given your knight for a pawn. 17.Nc3 was much better: it moves your knight out of danger first.

After the move: 17.Rac1 b5 18.Bb3 bxa4 19.Bxa4 Rab8 20.Rc6 Qe7 21.Bb3  
Stockfish's line: 17.Nc3 Bg6 18.Ne2 Bc5 19.Rac1 Qe7 20.a3 Rad8

**21…Qe7** · Blunder · 86% → 52%

> After 22.g4 Bxg4 23.fxg4, you've given your bishop for a pawn. 21…Qh4 was much better: the queen covers g4, so that doesn't work.

After the move: 21…Qe7 22.g4 Bxg4 23.fxg4 Rad8 24.Qe1 Rd6 25.h4 Rfd8  
Stockfish's line: 21…Qh4 22.f4 Rab8 23.fxe5 Bg6 24.Bc2 Qg5 25.Qxg5

**23.Rfc1** · Blunder · 50% → 29%

> 23.Qd5 was much better: it threatens 24.Qxe5, winning the pawn.

After the move: 23.Rfc1 Rab8 24.g4 Bg6 25.R1c2 Bxe4 26.fxe4 Qxg4 27.Rc1  
Stockfish's line: 23.Qd5 Rad8 24.Qc4 Rc8 25.Qd5 Be3 26.dxc7 Rxc7

**23…Rfc8** · Mistake · 71% → 56%

> 23…Rab8 was better: it puts your rook on the open b-file.

After the move: 23…Rfc8 24.Bd5 Kh7 25.g4 Bg6 26.R1c2 cxd6 27.Rxb6 Rxc2  
Stockfish's line: 23…Rab8 24.g4 Bg6 25.R1c2 Bxe4 26.fxe4 Qxg4 27.Rc1

**24.Qc2** · Blunder · 44% → 16%

> Stockfish prefers 24.Bd5 (then 24…Kh7 25.g4 Bg6 26.R1c2 cxd6).

After the move: 24.Qc2 Be3 25.Rxc7 Bxc1 26.Rxd7 Rxc2 27.Bxc2 Bg5 28.Bb3  
Stockfish's line: 24.Bd5 Kh7 25.g4 Bg6 26.R1c2 cxd6 27.Rxb6 Rxc2

**24…Bd4** · Blunder · 84% → 50%

> After 25.Rxc7 Rxc7 26.dxc7, you lose a pawn. 24…Be3 was much better: it attacks the rook on c1.

After the move: 24…Bd4 25.Rxc7 Rxc7 26.dxc7 Rc8 27.Qc6 Qxc6 28.Rxc6 Kf8  
Stockfish's line: 24…Be3 25.Rxc7 Bxc1 26.Rxd7 Rxc2 27.Bxc2 Bg5 28.Bb3

**25.dxc7** · Blunder · 50% → 16%

> 25.Rxc7 was much better: it gives you a passed pawn on d6 and opens the c-file for your rook.

After the move: 25.dxc7 Ra7 26.g4 Bg6 27.h4 Kh7 28.Kh2 h5 29.f4  
Stockfish's line: 25.Rxc7 Rxc7 26.dxc7 Rc8 27.Qc6 Qxc6 28.Rxc6 Kf8

**25…Kh7** · Inaccuracy · 84% → 76%

> A small slip, and you're still clearly better. Stockfish prefers 25…Ra7 (then 26.g4 Bg6 27.h4 Kh7 28.Kh2).

After the move: 25…Kh7 26.Qc4 Ra7 27.g4 Bg6 28.Rc2 Rb7 29.Kg2 Bxe4  
Stockfish's line: 25…Ra7 26.g4 Bg6 27.h4 Kh7 28.Kh2 h5 29.f4

## Game 15: Italian Game: Classical Variation (White 1492, Black 1473)

**10…Bxa1** · Blunder · 41% → 9%

> 10…d5 was much better: it keeps the f-file next to your king closed.

After the move: 10…Bxa1 11.Bxf7+ Kf8 12.Bg5 Nxd4 13.Qa3+ Kxf7 14.Bxd8 Rxd8  
Stockfish's line: 10…d5 11.Qxc3 dxc4 12.d5 Ne7 13.Bh6 Rg8 14.Bg5

**13.Qb4+** · Blunder · 90% → 11%

> You missed 13.Qa3+: it wins Black's queen for a bishop (13…Kxf7 14.Bxd8 Rxd8 15.Ng5+ Ke8 16.Rxa1).

After the move: 13.Qb4+ c5 14.Qxc5+ d6 15.Qd5 Nxf3+ 16.gxf3 Bf6 17.Bf4  
Stockfish's line: 13.Qa3+ Kxf7 14.Bxd8 Rxd8 15.Ng5+ Ke8 16.Rxa1 h6

**27.Rc8** · Blunder · 9% → 0%

> This allows mate in 2: 27…Rd1+ 28.Kh2 Rh1#. 27.Rc1 was much better: the rook covers d1, and there's no mate.

After the move: 27.Rc8 Rd1+ 28.Kh2 Rh1#  
Stockfish's line: 27.Rc1 Bd5 28.Re1+ Kd6 29.Rd1 a5 30.f4 Kc5

**27…Bd5** · Mistake · 100% → 88%

> You had a forced mate in 2: 27…Rd1+ 28.Kh2 Rh1#.

After the move: 27…Bd5 28.a3 Kd6 29.f4 Rf7 30.Kf2 Be6 31.Rd8+ Kc6  
Stockfish's line: 27…Rd1+ 28.Kh2 Rh1#

**29.Rxh7** · Blunder · 12% → 0%

> This allows mate in 2: 29…Rd1+ 30.Kh2 Rh1#. 29.g4 was much better: it avoids the mate.

After the move: 29.Rxh7 Rd1+ 30.Kh2 Rh1#  
Stockfish's line: 29.g4 Rd1+ 30.Kh2 h6 31.f4 Rd2+ 32.Kg3 Rg2+

## Game 16: Scandinavian Defense: Blackburne Gambit (White 1263, Black 1660)

**8…Rc8** · Inaccuracy · 42% → 33%

> 8…Be7 was better: it avoids an isolated pawn on h7 (8…Rc8 9.Ne4 Be7 10.Nxf6+ gxf6 11.Be3).

After the move: 8…Rc8 9.Ne4 Be7 10.Nxf6+ gxf6 11.Be3 Qb6 12.O-O Rd8  
Stockfish's line: 8…Be7 9.Be3 O-O 10.O-O Rc8 11.a3 a6 12.h3

**9…Bh5** · Inaccuracy · 38% → 33%

> 9…Bxf3 was better: it trades your bishop for the knight.

After the move: 9…Bh5 10.Ne4 Be7 11.Nxf6+ Bxf6 12.Bxf6 gxf6 13.c3 Kf8  
Stockfish's line: 9…Bxf3 10.Bxf3 Be7 11.Ne2 Qb6 12.Bc1 O-O 13.c3

**10.g4** · Mistake · 67% → 53%

> Stockfish prefers 10.Ne4 (then 10…Be7 11.Nxf6+ Bxf6 12.Bxf6 gxf6).

After the move: 10.g4 Bg6 11.Bd3 Ne7 12.d5 Nfxd5 13.Nxd5 exd5 14.Bxg6  
Stockfish's line: 10.Ne4 Be7 11.Nxf6+ Bxf6 12.Bxf6 gxf6 13.c3 Kf8

**11.Nh4** · Mistake · 52% → 41%

> 11.O-O was better: it gets your king castled.

After the move: 11.Nh4 Bb4 12.Nf3 h6 13.Bxf6 Qxf6 14.O-O O-O 15.Bd3  
Stockfish's line: 11.O-O Bb8 12.Re1 O-O 13.Qd2 Qb6 14.Bd3 Rfd8

**11…Qa5** · Mistake · 59% → 48%

> 11…Bb4 was better: it avoids an isolated pawn on h7 (11…Qa5 12.Bxf6 gxf6 13.d5 Ne5 14.O-O).

After the move: 11…Qa5 12.Bxf6 gxf6 13.d5 Ne5 14.O-O Qb4 15.Nb5 Bxc2  
Stockfish's line: 11…Bb4 12.Nf3 h6 13.Bxf6 Qxf6 14.O-O O-O 15.Bd3

**13.h4** · Mistake · 50% → 39%

> After 13…Ba3 14.Bc1 Bb4 15.Kf1 Bxc3 16.bxc3 Qxc3, you lose a pawn. 13.Bxf6 was better: it trades your bishop for the knight.

After the move: 13.h4 Ba3 14.Bc1 Bb4 15.Kf1 Bxc3 16.bxc3 Qxc3 17.Rb1  
Stockfish's line: 13.Bxf6 gxf6 14.d5 Ne5 15.a3 Ke7 16.Kf1 Qb6

**13…Ne4** · Mistake · 61% → 50%

> You missed 13…Ba3: it wins a pawn (14.Bc1 Bb4 15.Kf1 Bxc3 16.bxc3 Qxc3).

After the move: 13…Ne4 14.Bd2 Nxd2 15.Qxd2 g5 16.Rd1 Rxh4 17.Rxh4 gxh4  
Stockfish's line: 13…Ba3 14.Bc1 Bb4 15.Kf1 Bxc3 16.bxc3 Qxc3 17.Rb1

**17.Qd3** · Mistake · 51% → 33%

> Black was already threatening 17…Nxd4. 17.Qd3 doesn't deal with it: after 17…Nxd4, you lose a pawn. 17.Rd1 was better: it keeps the d-file next to your king closed.

After the move: 17.Qd3 Nxd4 18.Kf1 Bxc3 19.bxc3 Nxe2 20.Qxe2 O-O 21.Rh3  
Stockfish's line: 17.Rd1 Be7 18.Qe3 Bf6 19.d5 Bxc3+ 20.Qxc3 Qxc3+

**18.Qb5+** · Blunder · 32% → 3%

> This puts your queen on b5 where it can be taken: after 18…Nxb5 19.Bxb5+ Qxb5 20.axb4 Qxb4 21.Rxa7 Qxg4, you've given your queen and a pawn for a bishop. 18.Kf1 was much better: it keeps your pieces active (34 moves instead of 23).

After the move: 18.Qb5+ Nxb5 19.Bxb5+ Qxb5 20.axb4 Qxb4 21.Rxa7 Qxg4 22.Ra5  
Stockfish's line: 18.Kf1 Bxc3 19.bxc3 Nxe2 20.Qxe2 O-O 21.Rh3 Rd5

## Game 17: Four Knights Game: Italian Variation (White 1275, Black 1722)

**6.Nc3** · Blunder · 50% → 26%

> After 6…dxc4, you lose your bishop. 6.Bd3 was much better: it moves your bishop out of danger first.

After the move: 6.Nc3 dxc4 7.Qe2 Be6 8.O-O f6 9.b3 Bb4 10.bxc4  
Stockfish's line: 6.Bd3 dxe4 7.Bxe4 Bd6 8.O-O O-O 9.Re1 Bg4

**12.d5** · Mistake · 22% → 12%

> 12.d5 offers the pawn to open lines at Black's king, but 12…Bxd5 just takes it, and the attack isn't worth the pawn. 12.Be3 was better: it develops another piece.

After the move: 12.d5 Bxd5 13.Be3 Bb4 14.Rc1 a6 15.h3 Rhe8 16.Nd2  
Stockfish's line: 12.Be3 Nxd4 13.Nxd4 exd4 14.Qxd4 Qxd4 15.Bxd4 Rxd4

## Game 18: Petrov's Defense (White 1375, Black 1261)

**6.Qe2** · Mistake · 59% → 49%

> 6.Be2 was better: it develops another piece.

After the move: 6.Qe2 d5 7.Bf4 Nc6 8.Nc3 Nxc3 9.bxc3 Bf5 10.Bxc7  
Stockfish's line: 6.Be2 Qd8 7.O-O Be7 8.Bd3 Nf6 9.c4 O-O

**12.Bf4** · Blunder · 47% → 11%

> 12…Nxf2 forks your rook and your rook: you lose a pawn. 12.Re1 was much better: it moves your rook off d1, out of the way of 12…Nxf2.

After the move: 12.Bf4 Nxf2 13.Bc4 Bf6 14.d5 Nb8 15.Rhf1 Nxd1 16.Rxd1  
Stockfish's line: 12.Re1 Bd8 13.Rg1 Rb8 14.h3 Nxe3 15.fxe3 b5

**22.Nbd2** · Inaccuracy · 14% → 8%

> After 22…Nxd4, you lose a pawn. 22.Nc3 was better: it wins a pawn (22…Ba6 23.Nxa4).

After the move: 22.Nbd2 Nxd4 23.Nc3 Bd7 24.Nde4 Ne6 25.Be3 Kh8 26.Bc4  
Stockfish's line: 22.Nc3 Ba6 23.Nxa4 Bf6 24.Bxh6 Nxd4 25.Rxf6 Nxb3+

## Game 19: Ruy Lopez: Berlin Defense (White 1437, Black 1526)

**9…Be6** · Inaccuracy · 44% → 35%

> 9…Bxf3 was better: it trades your bishop for the knight.

After the move: 9…Be6 10.Bxe6 fxe6 11.a4 Bg7 12.axb5 axb5 13.Rxa8 Qxa8  
Stockfish's line: 9…Bxf3 10.Qxf3 Bh6 11.a4 Na5 12.Bc2 b4 13.d4

**10.Bc2** · Mistake · 65% → 53%

> 10.Bxe6 was better: it trades bishops.

After the move: 10.Bc2 Bg7 11.a4 Bd7 12.d4 O-O 13.dxe5 Nxe5 14.Nxe5  
Stockfish's line: 10.Bxe6 fxe6 11.a4 Bg7 12.axb5 axb5 13.Rxa8 Qxa8

**15…Bf6** · Inaccuracy · 54% → 48%

> A small slip. Stockfish prefers 15…a5 (then 16.a4 Nd4 17.cxd4 exd4 18.Nxf7).

After the move: 15…Bf6 16.Ngf3 Na5 17.Bc2 c5 18.a4 Rfb8 19.axb5 axb5  
Stockfish's line: 15…a5 16.a4 Nd4 17.cxd4 exd4 18.Nxf7 dxe3 19.fxe3

**18…Bc6** · Inaccuracy · 49% → 41%

> A small slip. Stockfish prefers 18…Bg7 (then 19.a4 Rfc8 20.Qd1 h6 21.Nf1).

After the move: 18…Bc6 19.b4 Nb7 20.d4 Rfe8 21.a4 Bg7 22.bxc5 dxc5  
Stockfish's line: 18…Bg7 19.a4 Rfc8 20.Qd1 h6 21.Nf1 Be6 22.Qd2

**22…a5** · Inaccuracy · 45% → 36%

> A small slip. Stockfish prefers 22…Nd8 (then 23.Bd5 Qb7 24.Bxf6 Bxf6 25.a4).

After the move: 22…a5 23.a4 b4 24.d4 Qc7 25.Bxf6 Bxf6 26.dxe5 dxe5  
Stockfish's line: 22…Nd8 23.Bd5 Qb7 24.Bxf6 Bxf6 25.a4 Ne6 26.Bxc6

**23.Ng4** · Inaccuracy · 64% → 57%

> 23…h5 then attacks your knight. 23.a4 was better.

After the move: 23.Ng4 h5 24.Ne3 Qe8 25.Bxf6 Bxf6 26.a4 b4 27.Nd5  
Stockfish's line: 23.a4 b4 24.d4 Qc7 25.Bxf6 Bxf6 26.dxe5 dxe5

**24.Bc2** · Inaccuracy · 59% → 52%

> After 24…Nd8 25.Nfxe5 dxe5, you've given your knight for a pawn. 24.Bd5 was better: it attacks the bishop on c6.

After the move: 24.Bc2 Nd8 25.Nfxe5 dxe5 26.Qf3 Ne6 27.Bxf6 Bxf6 28.Nxf6+  
Stockfish's line: 24.Bd5 Bxd5 25.exd5 h5 26.Nxf6+ Bxf6 27.h4 Bxg5

**27…f6** · Inaccuracy · 51% → 45%

> 27…Qe6 was better: it gets your queen out of reach of the bishop on g5.

After the move: 27…f6 28.Bd2 Qf7 29.d4 Na5 30.d5 Bd7 31.b3 axb3  
Stockfish's line: 27…Qe6 28.b3 d5 29.exd5 Qxd5 30.c4 bxc4 31.dxc4

**28…g5** · Inaccuracy · 49% → 39%

> A small slip. Stockfish prefers 28…f5 (then 29.Bg5 Qf7 30.Rab1 Nd8 31.b3).

After the move: 28…g5 29.b3 d5 30.exd5 Bxd5 31.bxa4 bxa4 32.Nd2 g4  
Stockfish's line: 28…f5 29.Bg5 Qf7 30.Rab1 Nd8 31.b3 Ne6 32.bxa4

**29…axb3** · Mistake · 37% → 22%

> Taking on b3 looked free, but the bishop on c2 defends it: after 30.Bxb3+ Rf7 31.Nd2 Na5 32.Bxf7+ Qxf7, you've given your rook for a bishop. 29…d5 was better: nothing is lost there (29…d5 30.exd5 Bxd5 31.c4).

After the move: 29…axb3 30.Bxb3+ Rf7 31.Nd2 Na5 32.Bxf7+ Qxf7 33.c4 bxc4  
Stockfish's line: 29…d5 30.exd5 Bxd5 31.c4 Bc6 32.cxb5 Bxb5 33.Nd2

**30…Kh8** · Mistake · 22% → 12%

> After 31.Nxg5 Qe8 32.Ne6 Rg8 33.Nc7 Qg6 34.Nxa8, you lose your rook and a pawn. 30…Rf7 was better: it avoids an isolated pawn on h5 (30…Kh8 31.Nxg5 Qe8 32.Ne6).

After the move: 30…Kh8 31.Nxg5 Qe8 32.Ne6 Rg8 33.Nc7 Qg6 34.Nxa8 c4  
Stockfish's line: 30…Rf7 31.Nd2 Nd8 32.Qxh5 Ne6 33.Nf1 Nf4 34.Bxf7+

**31.d4** · Blunder · 88% → 58%

> You missed 31.Nxg5: it wins the rook and a pawn (31…Qe8 32.Ne6 Rg8 33.Nc7 Qg6 34.Nxa8).

After the move: 31.d4 Bxe4 32.dxc5 dxc5 33.Bxg5 Bh7 34.Be3 c4 35.Bc2  
Stockfish's line: 31.Nxg5 Qe8 32.Ne6 Rg8 33.Nc7 Qg6 34.Nxa8 c4

**32…exd4** · Mistake · 33% → 20%

> 32…Qe8 was better: it stops your opponent's knight settling on d4.

After the move: 32…exd4 33.Nxd4 Be8 34.Red1 Qf7 35.Nf5 Ra6 36.h4 g4  
Stockfish's line: 32…Qe8 33.Reb1 Na5 34.d5 Bd7 35.Nd2 g4 36.h4

**33.cxd4** · Blunder · 80% → 55%

> You missed 33.Nxd4: it wins a pawn.

After the move: 33.cxd4 Bxe4 34.Bxe4 Qxe4 35.a4 bxa4 36.Qxc4 Qe8 37.Qc2  
Stockfish's line: 33.Nxd4 Be8 34.Red1 Qf7 35.Nf5 Ra6 36.h4 g4

**35…Qg6** · Mistake · 48% → 31%

> White was already threatening 36.Qxb5. 35…Qg6 doesn't deal with it: after 36.Qxb5, you lose a pawn. 35…Qd5 was better: the queen covers b5, so that doesn't work.

After the move: 35…Qg6 36.Qxb5 Qf7 37.Rab1 Nd8 38.d5 c3 39.Qc4 Ra5  
Stockfish's line: 35…Qd5 36.Rab1 Rf7 37.Qxb5 Qxb5 38.Rxb5 Rxa2 39.h4

**36…Na5** · Mistake · 29% → 14%

> 36…Qf7 was better: it guards your knight on b7.

After the move: 36…Na5 37.Bd2 Kh7 38.Rac1 Rfb8 39.Qd5 Ra7 40.Re6 Nb3  
Stockfish's line: 36…Qf7 37.Rab1 Nd8 38.d5 c3 39.Qc4 Qg6 40.Qxc3

**37…Rfb8** · Inaccuracy · 18% → 12%

> After 38.Qd5 Nb3 39.axb3 Rxa1 40.Rxa1 cxb3 41.Qxd6, you lose your knight. 37…Qf7 was better: the queen covers d5, so that doesn't work.

After the move: 37…Rfb8 38.Qd5 Nb3 39.axb3 Rxa1 40.Rxa1 cxb3 41.Qxd6 Qe8  
Stockfish's line: 37…Qf7 38.Bxa5 g4 39.hxg4 hxg4 40.Nh2 d5 41.Bb6

**38.Qd7** · Mistake · 88% → 70%

> You missed 38.Qd5: it wins the knight (38…Nb3 39.axb3 Rxa1 40.Rxa1 cxb3 41.Qxd6).

After the move: 38.Qd7 Bf8 39.Bc3 Kg8 40.Nd2 Rb7 41.Qe6+ Qf7 42.Qf5  
Stockfish's line: 38.Qd5 Nb3 39.axb3 Rxa1 40.Rxa1 cxb3 41.Qxd6 Qe8

**38…Rd8** · Inaccuracy · 30% → 20%

> After 39.Qb5 c3 40.Bxc3, you lose a pawn. 38…Bf8 was better: it puts your rook on the open b-file.

After the move: 38…Rd8 39.Qb5 c3 40.Bxc3 g4 41.hxg4 hxg4 42.Nh2 Qg5  
Stockfish's line: 38…Bf8 39.Bc3 Kg8 40.Nd2 Rb7 41.Qe6+ Qf7 42.Qf5

**39.Qc7** · Blunder · 80% → 56%

> 39.Qb5 was much better: it doesn't give your opponent a passed pawn on c4.

After the move: 39.Qc7 Rdc8 40.Qxd6 c3 41.Bxg5 Rc6 42.Qd5 fxg5 43.Nxg5  
Stockfish's line: 39.Qb5 c3 40.Bxc3 g4 41.hxg4 hxg4 42.Nh2 Qg5

**39…g4** · Blunder · 44% → 8%

> After 40.Nh4 Qc2 41.Bxa5 gxh3, you've given your knight for a pawn. 39…Rdc8 was much better: it attacks the queen on c7.

After the move: 39…g4 40.Nh4 Qc2 41.Bxa5 gxh3 42.Bb4 Bh6 43.Qf7 Rg8  
Stockfish's line: 39…Rdc8 40.Qxd6 c3 41.Bxg5 Rc6 42.Qd5 fxg5 43.Nxg5

**40.hxg4** · Mistake · 92% → 74%

> You missed 40.Nh4: it wins Black's knight for a pawn (40…Qc2 41.Bxa5 gxh3).

After the move: 40.hxg4 Rdc8 41.Qxd6 hxg4 42.Nh4 Qh5 43.g3 c3 44.Bf4  
Stockfish's line: 40.Nh4 Qc2 41.Bxa5 gxh3 42.Bb4 Bh6 43.Qf7 Rg8

**43…Rc6** · Mistake · 25% → 11%

> 43…c3 was better: it kicks the bishop off d2 first (44.Bf4 Nc4 45.Qb4).

After the move: 43…Rc6 44.Qd7 c3 45.Bf4 Bf8 46.Rac1 Rcc8 47.Re3 c2  
Stockfish's line: 43…c3 44.Bf4 Nc4 45.Qb4 Nd2 46.Qb7 Re8 47.Kg2

**45.Re8+** · Blunder · 89% → 8%

> This puts your rook on e8 where it can be taken: after 45…Qxe8 46.Qxe8+ Rxe8, you lose your rook. 45.Bf4 was much better: it puts your bishop on f4, an outpost no pawn can chase it from and puts your rook on the open e-file.

After the move: 45.Re8+ Qxe8 46.Qxe8+ Rxe8 47.Be3 Kg8 48.Kg2 Rd8 49.Rb1  
Stockfish's line: 45.Bf4 Bf8 46.Rac1 Rcc8 47.Re3 c2 48.Re2 Rd8

**45…Rxe8** · Inaccuracy · 92% → 87%

> Taking on e8 with the queen, 45…Qxe8, was better.

After the move: 45…Rxe8 46.Be3 Bf8 47.d5 Rd6 48.Qa4 Rxd5 49.Bd4 Re6  
Stockfish's line: 45…Qxe8 46.Qxe8+ Rxe8 47.Be3 Kg8 48.Kg2 Rd8 49.Rb1

## Game 20: Bishop's Opening: Ponziani Gambit (White 1100, Black 1569)

**3…d5** · Mistake · 54% → 41%

> You missed 3…exd4: it wins a pawn.

After the move: 3…d5 4.dxe5 dxc4 5.Qxd8+ Kxd8 6.exf6 gxf6 7.Ne2 Bc5  
Stockfish's line: 3…exd4 4.Nf3 Nxe4 5.Qxd4 Nf6 6.Nc3 Be7 7.Bg5

**8…Bb4** · Blunder · 40% → 15%

> 8…Be6 was much better: it develops another piece.

After the move: 8…Bb4 9.O-O-O+ Bd7 10.Nd5 Ba5 11.Nf3 Kc8 12.Nd4 h5  
Stockfish's line: 8…Be6 9.Rd1+ Kc8 10.Nge2 c6 11.Nd4 b5 12.Be3

**9.Ne2** · Mistake · 85% → 71%

> 9.O-O-O+ was better: it gets your king castled and puts your rook on the open d-file.

After the move: 9.Ne2 c6 10.O-O-O+ Ke8 11.Ng3 Rg8 12.Bd6 a5 13.a3  
Stockfish's line: 9.O-O-O+ Bd7 10.Nd5 Ba5 11.Nf3 Kc8 12.Nd4 h5

**9…Bg4** · Inaccuracy · 29% → 23%

> A small slip in a hard position. Stockfish prefers 9…c6 (then 10.O-O-O+ Ke8 11.Ng3 Rg8 12.Bd6).

After the move: 9…Bg4 10.O-O-O+ Nd7 11.f3 Be6 12.Nd5 Bxd5 13.Rxd5 c6  
Stockfish's line: 9…c6 10.O-O-O+ Ke8 11.Ng3 Rg8 12.Bd6 a5 13.a3

**10.Rd1+** · Inaccuracy · 77% → 68%

> 10.O-O-O+ was better: it gets your king castled.

After the move: 10.Rd1+ Nd7 11.f3 Be6 12.a3 Ba5 13.Kf2 c6 14.Rd2  
Stockfish's line: 10.O-O-O+ Nd7 11.f3 Be6 12.Nd5 Bxd5 13.Rxd5 c6

**11…Bh5** · Blunder · 34% → 10%

> 11…Be6 was much better: it avoids an isolated pawn on h6 (11…Bh5 12.h4 h6 13.g4).

After the move: 11…Bh5 12.h4 h6 13.g4 Bg6 14.h5 Bh7 15.Kf2 Kc8  
Stockfish's line: 11…Be6 12.a3 Ba5 13.Kf2 c6 14.Nd4 h5 15.Rd2

**13.Bg3** · Mistake · 86% → 68%

> Stockfish prefers 13.Bh6 (then 13…Bf8 14.Bxf8 Rxf8 15.f4 h6).

After the move: 13.Bg3 h5 14.Bh4 Ke7 15.h3 hxg4 16.hxg4 c6 17.Kf2  
Stockfish's line: 13.Bh6 Bf8 14.Bxf8 Rxf8 15.f4 h6 16.f5 Bh7

**13…f5** · Blunder · 32% → 7%

> This puts your pawn on f5 where it can be taken: after 14.exf5 Bxf5 15.gxf5, you lose your bishop. 13…h5 was much better: nothing is lost there (13…h5 14.Bh4 Ke7 15.h3).

After the move: 13…f5 14.exf5 Bxf5 15.gxf5 Kc8 16.Kd2 Re8 17.Kc1 a5  
Stockfish's line: 13…h5 14.Bh4 Ke7 15.h3 hxg4 16.hxg4 c6 17.Kf2

**22.Re4** · Inaccuracy · 91% → 83%

> Black was already threatening 22…Nf3+, which forks your king and your bishop. 22.Re4 doesn't deal with it: after 22…Nf3+ 23.Kf2 Rxe4 24.Kxf3, you've given your rook for a knight. 22.O-O was better: it gets your king castled and puts your rook on the open d-file.

After the move: 22.Re4 Nf3+ 23.Kf2 Rxe4 24.Kxf3 Re6 25.bxc4 b4 26.Nd4  
Stockfish's line: 22.O-O Nc6 23.Rd2 Kb7 24.Bf6 Ne5 25.Bxe5 Rxe5

**24…Re5** · Inaccuracy · 20% → 11%

> 25.Bf6 then attacks your rook. 24…Re6 was better.

After the move: 24…Re5 25.Bf6 Rc5 26.h4 cxb3 27.cxb3 Kb7 28.Nf4 Rg8  
Stockfish's line: 24…Re6 25.Nf4 Ra6 26.bxc4 b4 27.Rc1 Kb7 28.Be7

**26.Bg3** · Blunder · 86% → 56%

> After 26…Rf8+ 27.Nf4 cxb3 28.axb3 g5 29.h4 gxf4, you lose your knight. 26.Bd8 was much better: nothing is lost there (26.Bd8 Re6 27.h4 Ra6).

After the move: 26.Bg3 Rf8+ 27.Nf4 cxb3 28.axb3 g5 29.h4 gxf4 30.Bf2  
Stockfish's line: 26.Bd8 Re6 27.h4 Ra6 28.g5 Rb8 29.Nf4 Rxa2

**27.Kg2** · Blunder · 55% → 9%

> After 27…Rxe2+, you lose your knight. 27.Nf4 was much better: it moves your knight out of danger first.

After the move: 27.Kg2 Rxe2+ 28.Kg1 Rxc2 29.bxc4 Rxc4 30.g5 Re8 31.h4  
Stockfish's line: 27.Nf4 cxb3 28.axb3 g5 29.h4 gxf4 30.Bf2 c5
