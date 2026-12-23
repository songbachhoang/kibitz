# Move notes on 20 club games

Every inaccuracy, mistake and blunder in 20 rated rapid games between 1200–1700 players (a public
Lichess arena, names left out), reviewed with the phone's settings. Under each note: the engine
line after the move played, and the engine's line from the position before it. Made by
`npx tsx scripts/print-notes.mts`.

230 notes in all.

## Game 1: Sicilian Defense: Old Sicilian (White 1637, Black 1412)

**13.exd5** · Inaccuracy · 54% → 49%

> A small slip. Stockfish prefers 13.Nd2 (then 13…Qe8 14.Bxf6 Bxf6 15.Qb3 Qd7).

After the move: 13.exd5 exd5 14.Qe2 Qd6 15.Nd2 Nxg4 16.Qxg4 Rf7 17.Be3  
Stockfish's line: 13.Nd2 Qe8 14.Bxf6 Bxf6 15.Qb3 Qd7 16.Nxf6+ Rxf6

**13…Qxd5** · Mistake · 51% → 36%

> Stockfish prefers 13…exd5 (then 14.Qe2 Qd6 15.Nd2 Nxg4 16.Qxg4).

After the move: 13…Qxd5 14.Nd2 Nxg4 15.Qxg4 b6 16.a4 h6 17.Be3 Kh7  
Stockfish's line: 13…exd5 14.Qe2 Qd6 15.Nd2 Nxg4 16.Qxg4 Rf7 17.Be3

**16.Qe2** · Inaccuracy · 59% → 52%

> After 16…Rf4 17.g3 Qf3 18.Qd1 Rff8 19.Nd2 Qxd3, you lose a pawn. Stockfish prefers 16.Nd2 (then 16…Raf8 17.Qe2 Rf4 18.g3 R4f5).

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

> After 18…Rdf8 19.Rf1 Rf4 20.g3 Rf3 21.Rad1 Qxa2, you lose a pawn. Stockfish prefers 18.Nd2 (then 18…Rf4 19.g3 Rf5 20.Ne4 Rdf8).

After the move: 18.Na3 Rdf8 19.Rf1 Rf4 20.g3 Rf3 21.Rad1 Qxa2 22.Rd2  
Stockfish's line: 18.Nd2 Rf4 19.g3 Rf5 20.Ne4 Rdf8 21.Qe3 Rf3

**18…Kg7** · Inaccuracy · 53% → 46%

> You missed 18…Rdf8: it wins a pawn (19.Rf1 Rf4 20.g3 Rf3 21.Rad1 Qxa2).

After the move: 18…Kg7 19.Nc2 Rdf8 20.Ne3 Qd8 21.Rf1 Rf4 22.g3 Rf3  
Stockfish's line: 18…Rdf8 19.Rf1 Rf4 20.g3 Rf3 21.Rad1 Qxa2 22.Rd2

**19.Qe4** · Inaccuracy · 54% → 48%

> A small slip. Stockfish prefers 19.Nc2 (then 19…Rdf8 20.Ne3 Qd8 21.Rf1 Rf4).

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

> After 23.Nc4 Rf7 24.Rd6 Rc7 25.Rxe6, you lose a pawn. Stockfish prefers 22…Rf7 (then 23.Rd6 Rc7 24.Rxe6 Kf7 25.Rd6).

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

> A small slip. Stockfish prefers 29.Nxe5 (then 29…Nc3 30.Rc6 Ne2+ 31.Kf2 Nf4).

After the move: 29.Rxe5 Rf4 30.Nd6 Rf8 31.Re7+ Kf6 32.Rxh7 Ke5 33.Nf7+  
Stockfish's line: 29.Nxe5 Nc3 30.Rc6 Ne2+ 31.Kf2 Nf4 32.Rc7+ Kg8

**29…Rh5** · Inaccuracy · 44% → 38%

> A small slip. Stockfish prefers 29…Rf4 (then 30.Nd6 Rf8 31.Re7+ Kf6 32.Rxh7).

After the move: 29…Rh5 30.Re7+ Kf6 31.Rb7 Nc3 32.Rb6+ Ke7 33.Rb2 Kd7  
Stockfish's line: 29…Rf4 30.Nd6 Rf8 31.Re7+ Kf6 32.Rxh7 Ke5 33.Nf7+

**32.e5+** · Mistake · 73% → 54%

> 32.g3 was better: it gives you a passed pawn on e4.

After the move: 32.e5+ Ke6 33.g4 Ne2+ 34.Kf2 Rh2+ 35.Ke3 Nd4 36.f4  
Stockfish's line: 32.g3 Nb5 33.Ra6+ Kg7 34.Kg2 Nd4 35.f4 Nc2

**33.Ra6+** · Inaccuracy · 56% → 50%

> A small slip. Stockfish prefers 33.g4 (then 33…Ne2+ 34.Kf2 Rh2+ 35.Ke3 Nc1).

After the move: 33.Ra6+ Kd5 34.g4 Rg5 35.Ne3+ Kd4 36.f4 Ne2+ 37.Kf2  
Stockfish's line: 33.g4 Ne2+ 34.Kf2 Rh2+ 35.Ke3 Nc1 36.f4 Kd5

**35.Ra5** · Mistake · 46% → 32%

> Stockfish prefers 35.Nc2 (then 35…Kd5 36.Kf2 Re5 37.Ne3+ Kd4).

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

> A small slip. Stockfish prefers 38.Ra7 (then 38…c4 39.Rd7+ Nd5 40.Ne3 Kc5).

After the move: 38.Ra4+ c4 39.Ne3 Rc5 40.Ra7 Nd5 41.Rd7 c3 42.Nc2+  
Stockfish's line: 38.Ra7 c4 39.Rd7+ Nd5 40.Ne3 Kc5 41.Nxd5 Rxd5

**39…Nd3+** · Inaccuracy · 69% → 60%

> A small slip. Stockfish prefers 39…Rc5 (then 40.Ra7 h5 41.Re7 Re5 42.Nc2+).

After the move: 39…Nd3+ 40.Ke2 Nc1+ 41.Kd2 Nb3+ 42.Ke2 Rc5 43.Ra7 h5  
Stockfish's line: 39…Rc5 40.Ra7 h5 41.Re7 Re5 42.Nc2+ Kc3 43.Rxe5

**40…Re5** · Blunder · 56% → 0%

> This allows mate in 1: 41.Rxc4#. 40…Nc1+ was much better: it avoids the mate.

After the move: 40…Re5 41.Rxc4#  
Stockfish's line: 40…Nc1+ 41.Kd2 Nb3+ 42.Ke2 Rc5 43.Ra7 h5 44.Rd7+

## Game 2: Four Knights Game (White 1243, Black 1228)

**6…Bxd4** · Mistake · 47% → 34%

> Taking on d4 looked free, but the queen on d1 defends it: after 7.Qxd4, you've given your bishop for a pawn. Stockfish prefers 6…Bd6 (then 7.dxe5 Bxe5 8.Bd3 O-O 9.O-O).

After the move: 6…Bxd4 7.Qxd4 Nc6 8.Qd3 Qe7 9.Bg5 h6 10.Bh4 g5  
Stockfish's line: 6…Bd6 7.dxe5 Bxe5 8.Bd3 O-O 9.O-O Re8 10.Nb5

**8.Qd1** · Mistake · 68% → 54%

> 8.Bf4 was better: it keeps your pieces active (52 moves instead of 38) and develops another piece.

After the move: 8.Qd1 O-O 9.f4 Ned7 10.Qf3 Re8 11.Bd3 Nxe4 12.Bxe4  
Stockfish's line: 8.Bf4 Nc6 9.Qd2 Be6 10.O-O-O Qe7 11.Nd5 Bxd5

**8…Nc6** · Inaccuracy · 46% → 37%

> 8…O-O was better: it gets your king castled.

After the move: 8…Nc6 9.g4 Be6 10.Bg2 Nd7 11.Be3 Qe7 12.Qd2 O-O-O  
Stockfish's line: 8…O-O 9.f4 Ned7 10.Qf3 Re8 11.Bd3 Nxe4 12.Bxe4

**9.Bc4** · Inaccuracy · 63% → 57%

> A small slip. Stockfish prefers 9.g4 (then 9…Be6 10.Bg2 Nd7 11.Be3 Qe7).

After the move: 9.Bc4 Be6 10.Bd3 d5 11.O-O dxe4 12.Nxe4 Nb4 13.Nxf6+  
Stockfish's line: 9.g4 Be6 10.Bg2 Nd7 11.Be3 Qe7 12.Qd2 O-O-O

**9…Qe7** · Inaccuracy · 43% → 37%

> 9…Be6 was better: it chases the bishop off c4 first (10.Bd3 d5 11.O-O).

After the move: 9…Qe7 10.O-O O-O 11.Re1 Ne5 12.Bf1 Ng6 13.b3 Bd7  
Stockfish's line: 9…Be6 10.Bd3 d5 11.O-O dxe4 12.Nxe4 Nb4 13.Nxf6+

**10…Ng8** · Mistake · 37% → 23%

> 10…O-O was better: it gets your king castled and develops another piece.

After the move: 10…Ng8 11.Nd5 Qd8 12.Qf3 Be6 13.Qg3 Kf8 14.b3 Bxd5  
Stockfish's line: 10…O-O 11.Re1 Ne5 12.Bf1 Ng6 13.a4 h6 14.a5

**11.Bf4** · Mistake · 77% → 66%

> 11.Nd5 was better: it chases the queen off e7 first (11…Qd8 12.Qf3 Be6).

After the move: 11.Bf4 Be6 12.Nd5 Qd8 13.Re1 Nge7 14.Bg3 Ne5 15.Bb3  
Stockfish's line: 11.Nd5 Qd8 12.Qf3 Be6 13.Qg3 Kf8 14.b3 Bxd5

**11…Qf6** · Inaccuracy · 34% → 26%

> 11…Be6 was better: it develops another piece.

After the move: 11…Qf6 12.Nd5 Qd8 13.Bb3 h6 14.Bg3 Nge7 15.Bh4 Qd7  
Stockfish's line: 11…Be6 12.Nd5 Qd8 13.Re1 Nge7 14.Bg3 Ne5 15.Bb3

**12…Qg6** · Mistake · 22% → 3%

> 13.Nxc7+ forks your king and your rook: after 13…Ke7 14.Qd3 Bxh3 15.Qxh3, you lose your bishop. 12…Qd8 was better: the queen covers c7, so that doesn't work.

After the move: 12…Qg6 13.Nxc7+ Ke7 14.Qd3 Bxh3 15.Qxh3 Rd8 16.Rae1 h5  
Stockfish's line: 12…Qd8 13.Qd3 Nf6 14.Bg5 Ne5 15.Qd4 h6 16.Bxf6

**15.Nxf6** · Mistake · 92% → 76%

> Stockfish prefers 15.e5 (then 15…dxe5 16.Rad1 Bd7 17.Bxe5 Nxd5).

After the move: 15.Nxf6 gxf6 16.Bf1 Ne5 17.Qc3 b6 18.Bg3 Nd7 19.Qc6  
Stockfish's line: 15.e5 dxe5 16.Rad1 Bd7 17.Bxe5 Nxd5 18.Bxd5 Nxe5

**15…Qxf6** · Mistake · 24% → 8%

> Stockfish prefers 15…gxf6 (then 16.Bf1 Ne5 17.Qc3 b6 18.Bg3).

After the move: 15…Qxf6 16.e5 dxe5 17.Qd5+ Bd7 18.Rad1 Qf5 19.Bxe5 Kc8  
Stockfish's line: 15…gxf6 16.Bf1 Ne5 17.Qc3 b6 18.Bg3 Nd7 19.Qc6

**16.Rad1** · Blunder · 92% → 54%

> Stockfish prefers 16.e5 (then 16…dxe5 17.Qd5+ Bd7 18.Rad1 Qf5).

After the move: 16.Rad1 g5 17.Bd2 Qxf3 18.gxf3 f6 19.Kh2 Ke7 20.f4  
Stockfish's line: 16.e5 dxe5 17.Qd5+ Bd7 18.Rad1 Qf5 19.Bxe5 Kc8

**16…h6** · Blunder · 46% → 6%

> White was already threatening 17.e5. 16…h6 doesn't deal with it: after 17.e5 Nxe5 18.Rxe5, you've given your knight for a pawn. 16…g5 was much better: it kicks the bishop off f4 first (17.Bd2 Qxf3 18.gxf3).

After the move: 16…h6 17.e5 Nxe5 18.Rxe5 a6 19.Re3 Rf8 20.Qe4 Rb8  
Stockfish's line: 16…g5 17.Bd2 Qxf3 18.gxf3 f6 19.Kh2 Ke7 20.f4

**17.b4** · Blunder · 94% → 53%

> You missed 17.e5: it wins Black's knight for a pawn (17…Nxe5 18.Rxe5).

After the move: 17.b4 g5 18.b5 Qxf4 19.Qxf4 gxf4 20.bxc6 bxc6 21.Bxf7  
Stockfish's line: 17.e5 Nxe5 18.Rxe5 a6 19.Re3 Rf8 20.Qe4 Rb8

**18.Bh2** · Inaccuracy · 53% → 47%

> A small slip. Stockfish prefers 18.b5 (then 18…Qxf4 19.Qxf4 gxf4 20.bxc6 bxc6).

After the move: 18.Bh2 Qxf3 19.gxf3 Be6 20.Bxe6 fxe6 21.b5 Na5 22.f4  
Stockfish's line: 18.b5 Qxf4 19.Qxf4 gxf4 20.bxc6 bxc6 21.Bxf7 Ke7

**19…Nxb4** · Mistake · 50% → 30%

> You missed 19…f6: it wins a pawn (20.f4 gxf4 21.Bxf4 Bxh3).

After the move: 19…Nxb4 20.Be5 Rg8 21.Bxf7 Rf8 22.Bf6+ Kd7 23.e5 Rxf7  
Stockfish's line: 19…f6 20.f4 gxf4 21.Bxf4 Bxh3 22.b5 Ne5 23.Bxe5

**20.c3** · Mistake · 70% → 54%

> 20.Be5 was better: it chases the rook off h8 first (20…Rg8 21.Bxf7 Rf8).

After the move: 20.c3 Nc6 21.e5 d5 22.Bxd5 Ke7 23.e6 Bxe6 24.Rb1  
Stockfish's line: 20.Be5 Rg8 21.Bxf7 Rf8 22.Bf6+ Kd7 23.e5 Rxf7

**20…Nxa2** · Blunder · 46% → 14%

> Stockfish prefers 20…Nc6 (then 21.e5 d5 22.Bxd5 Ke7 23.e6).

After the move: 20…Nxa2 21.Be5 Rf8 22.Bf6+ Ke8 23.e5 Be6 24.exd6 Kd7  
Stockfish's line: 20…Nc6 21.e5 d5 22.Bxd5 Ke7 23.e6 Bxe6 24.Rb1

**21…Bxh3** · Inaccuracy · 17% → 10%

> A small slip in a hard position. Stockfish prefers 21…Be6 (then 22.c4 Kc8 23.e5 dxe5 24.Bxe5).

After the move: 21…Bxh3 22.e5 d5 23.Bxd5 Ke7 24.e6 Bxe6 25.Bxb7 Rad8  
Stockfish's line: 21…Be6 22.c4 Kc8 23.e5 dxe5 24.Bxe5 Rd8 25.Bf6

**22…Rf8** · Inaccuracy · 15% → 9%

> 22…Ke7 was better: it chases the bishop off f7 first (23.Bd5 c6 24.Ba2).

After the move: 22…Rf8 23.Bd5 Kc8 24.e5 dxe5 25.Bxe5 Re8 26.Kh2  
Stockfish's line: 22…Ke7 23.Bd5 c6 24.Ba2 Rhd8 25.f4 gxf4 26.Bxf4

**23…g4** · Inaccuracy · 14% → 6%

> A small slip in a hard position. Stockfish prefers 23…Be6 (then 24.c4 Bxc4 25.e5 d5 26.e6).

After the move: 23…g4 24.e5 gxf3 25.Bg3 Bd7 26.exd6 c6 27.Re7 Rg8  
Stockfish's line: 23…Be6 24.c4 Bxc4 25.e5 d5 26.e6 Ke7 27.Bxc7

**29…Kc8** · Blunder · 2% → 0%

> This allows a back-rank mate in 1: 30.Re8#. 29…Kc6 was much better: it avoids the mate.

After the move: 29…Kc8 30.Re8#  
Stockfish's line: 29…Kc6 30.Re6+ Kb5 31.Rd5+ Ka4 32.Rd8 Rc4 33.Rxa8

## Game 3: Scotch Game: Benima Defense (White 1711, Black 1640)

**6…Bf6** · Inaccuracy · 42% → 34%

> 6…Nf6 was better: it develops another piece.

After the move: 6…Bf6 7.e5 Qe7 8.f4 d6 9.O-O dxe5 10.fxe5 Qxe5  
Stockfish's line: 6…Nf6 7.e5 d5 8.exf6 dxc4 9.Qxd8+ Bxd8 10.fxg7

**15…Be6** · Mistake · 27% → 7%

> After 16.Nb5+ Kc6 17.Bxe6 Bxh2+ 18.Kxh2 Kxb5, you've given your bishop for a pawn. Stockfish prefers 15…Bd4+ (then 16.Be3 Bxe3+ 17.Rxe3 c6 18.Rd1+).

After the move: 15…Be6 16.Nb5+ Kc6 17.Bxe6 Bxh2+ 18.Kxh2 Kxb5 19.Kg1 Rhe8  
Stockfish's line: 15…Bd4+ 16.Be3 Bxe3+ 17.Rxe3 c6 18.Rd1+ Kc7 19.Re7+

## Game 4: Nimzo-Larsen Attack: Modern Variation (White 1590, Black 1400)

**3…Nf6** · Mistake · 52% → 39%

> White was already threatening 4.Nxe5. 3…Nf6 doesn't deal with it: after 4.Nxe5 Nxe5 5.Bxe5, you lose a pawn. 3…e4 was better: it moves your pawn out of the way.

After the move: 3…Nf6 4.Nxe5 Nxe5 5.Bxe5 d5 6.e3 Bf5 7.Nc3 Nd7  
Stockfish's line: 3…e4 4.Nd4 Nxd4 5.Bxd4 d5 6.e3 h5 7.d3

**6.Bc3** · Inaccuracy · 65% → 57%

> You missed 6.Bxc7: it wins two pawns (6…d5 7.Bf4 Bg4 8.c3 d4 9.cxd4).

After the move: 6.Bc3 d5 7.e3 Be6 8.Be2 O-O-O 9.d3 c5 10.d4  
Stockfish's line: 6.Bxc7 d5 7.Bf4 Bg4 8.c3 d4 9.cxd4 Nd5

**13…Rhe8** · Inaccuracy · 25% → 19%

> A small slip in a hard position. Stockfish prefers 13…h5 (then 14.h4 Ng4 15.a4 d5 16.b4).

After the move: 13…Rhe8 14.b4 h5 15.a4 h4 16.b5 hxg3 17.hxg3 Rh8  
Stockfish's line: 13…h5 14.h4 Ng4 15.a4 d5 16.b4 f6 17.a5

**14.f4** · Mistake · 81% → 64%

> 14.b4 was better: it keeps the pawns in front of your king.

After the move: 14.f4 c5 15.Nf3 Nd5 16.Bxg7 Ne3 17.Qd2 Nxf1 18.Rxf1  
Stockfish's line: 14.b4 h5 15.a4 h4 16.b5 hxg3 17.hxg3 Rh8

**14…Ng4** · Inaccuracy · 36% → 29%

> You missed 14…c5: it wins White's rook for a knight and a pawn (15.Nf3 Nd5 16.Bxg7 Ne3 17.Qd2 Nxf1 18.Rxf1).

After the move: 14…Ng4 15.Qc1 d5 16.f5 Bh5 17.h3 Nh6 18.b4 Bf6  
Stockfish's line: 14…c5 15.Nf3 Nd5 16.Bxg7 Ne3 17.Qd2 Nxf1 18.Rxf1

**15…Bf6** · Inaccuracy · 28% → 22%

> A small slip in a hard position. Stockfish prefers 15…d5 (then 16.f5 Bh5 17.h3 c5 18.Nf3).

After the move: 15…Bf6 16.e4 c5 17.Ne2 Bxc3 18.Nxc3 f5 19.Qd2 Nf6  
Stockfish's line: 15…d5 16.f5 Bh5 17.h3 c5 18.Nf3 Ne3 19.Qxe3

**17…Kb8** · Mistake · 21% → 8%

> White was already threatening 18.h3. 17…Kb8 doesn't deal with it: after 18.h3 Nh6 19.f5 Nxf5 20.exf5 Bxf5, you've given your knight for two pawns. Stockfish prefers 17…f5 (then 18.h3 Nf6 19.exf5 Bf7 20.Qd2).

After the move: 17…Kb8 18.h3 Nh6 19.f5 Nxf5 20.exf5 Bxf5 21.g4 Be6  
Stockfish's line: 17…f5 18.h3 Nf6 19.exf5 Bf7 20.Qd2 Bd5 21.Bxf6

## Game 5: Italian Game: Two Knights Defense, Knight Attack, Normal Variation (White 1558, Black 1497)

**7…Ke8** · Mistake · 38% → 20%

> After 8.Bxd5, you lose your knight. 7…Ke6 was better: the king covers d5, so that doesn't work.

After the move: 7…Ke8 8.Bxd5 Qf6 9.Bxc6+ bxc6 10.Qh5+ Qf7 11.Qxf7+ Kxf7  
Stockfish's line: 7…Ke6 8.Nc3 Nb4 9.O-O c6 10.d4 Qf6 11.Qd1

**13…Ba6** · Inaccuracy · 21% → 14%

> A small slip in a hard position. Stockfish prefers 13…Bb7 (then 14.d3 c5 15.Qh4 Be7 16.Qg3).

After the move: 13…Ba6 14.d3 c5 15.Re1 Bb7 16.Ne4 Rf5 17.b3 a5  
Stockfish's line: 13…Bb7 14.d3 c5 15.Qh4 Be7 16.Qg3 Rd8 17.Re1

**15…Rh5** · Inaccuracy · 14% → 7%

> 16.Nf6+ forks your king, your queen and your rook: after 16…Kd8 17.Nxh5 gxh5 18.Qxh5, you've given your rook and a pawn for a knight. Stockfish prefers 15…Bb7 (then 16.Qh4 Qf7 17.Be3 c5 18.b3).

After the move: 15…Rh5 16.Nf6+ Kd8 17.Nxh5 gxh5 18.Qxh5 Kc8 19.Re1 Kb7  
Stockfish's line: 15…Bb7 16.Qh4 Qf7 17.Be3 c5 18.b3 Be7 19.Qg4

**25.Qxh7** · Inaccuracy · 95% → 90%

> 25.Qxh7 lets Black play 25…Qxg5. If you take the bishop (26.Rxe2), 26…Qxc1+ 27.Re1 Qxe1 is mate. you've given your bishop for a pawn. 25.Bf4 was better: it moves your bishop out of danger first.

After the move: 25.Qxh7 Qxg5 26.Qe4 Bb5 27.a4 Qf4 28.Qxf4 Bxf4 29.axb5  
Stockfish's line: 25.Bf4 Qh5 26.Qxh5 Bxh5 27.Bxd6 cxd6 28.Re7 Rb8

**25…Bb4** · Inaccuracy · 10% → 3%

> 25…Bb4 lets White play 26.Bf4. If you take the rook (26…Bxe1), 27.Qxc7 is mate. After 26…Ba5 27.Rxe2 Qxe2 28.Qf5+ Kb7 29.Qxa5, you've given two bishops for a rook. 25…Qxg5 was better: it wins the bishop.

After the move: 25…Bb4 26.Bf4 Ba5 27.Rxe2 Qxe2 28.Qf5+ Kb7 29.Qxa5 Rc8  
Stockfish's line: 25…Qxg5 26.Qe4 Bb5 27.a4 Qf4 28.Qxf4 Bxf4 29.axb5

**32…Qb4** · Blunder · 11% → 0%

> This allows mate in 7, starting with 33.Qxc7+. 32…Qxe5 was much better: the queen covers c7 and e7, and there's no mate.

After the move: 32…Qb4 33.Qxc7+ Ka6 34.Qxc6+ Qb6 35.Qc4+ Kb7 36.Re7+ Bd7  
Stockfish's line: 32…Qxe5 33.Rxe5 Bc2 34.Re3 Rd8 35.f3 Rd3 36.Rxd3

**35…Qa5** · Blunder · 1% → 0%

> This allows a back-rank mate in 6, starting with 36.Qc6+. 35…Bd7 was much better: the bishop covers c6 and c8, and there's no mate.

After the move: 35…Qa5 36.Qc6+ Qb6 37.Qc4+ Kb7 38.Re7+ Bd7 39.Rxd7+ Ka8  
Stockfish's line: 35…Bd7 36.Qd5 Qc6 37.Qe5 Qe6 38.Qxe6+ Bxe6 39.Rxe6+

**36.Qb8** · Blunder · 100% → 0%

> You had a forced back-rank mate in 6, starting with 36.Qc6+.

After the move: 36.Qb8 Qxe1#  
Stockfish's line: 36.Qc6+ Qb6 37.Qc4+ Kb7 38.Re7+ Bd7 39.Rxd7+ Ka8

## Game 6: Sicilian Defense: Old Sicilian (White 1014, Black 1544)

**4…g5** · Inaccuracy · 45% → 36%

> A small slip. Stockfish prefers 4…e6 (then 5.d4 cxd4 6.Nxd4 Nf6 7.Bf4).

After the move: 4…g5 5.d4 Bg7 6.d5 Na5 7.Be2 d6 8.O-O a6  
Stockfish's line: 4…e6 5.d4 cxd4 6.Nxd4 Nf6 7.Bf4 Bc5 8.Ndb5

**5.d3** · Inaccuracy · 64% → 55%

> A small slip. Stockfish prefers 5.d4 (then 5…Bg7 6.d5 Na5 7.Be2 d6).

After the move: 5.d3 Bg7 6.h4 g4 7.Nh2 h5 8.Bg5 Qa5 9.O-O  
Stockfish's line: 5.d4 Bg7 6.d5 Na5 7.Be2 d6 8.O-O a6

**8.Nh2** · Inaccuracy · 56% → 51%

> A small slip. Stockfish prefers 8.hxg4 (then 8…Bxg4 9.Qd2 Qa5 10.a3 Rb8).

After the move: 8.Nh2 Bxc3+ 9.bxc3 gxh3 10.gxh3 Nf6 11.Ng4 Nxg4 12.hxg4  
Stockfish's line: 8.hxg4 Bxg4 9.Qd2 Qa5 10.a3 Rb8 11.Bb3 Nf6

**8…g3** · Blunder · 49% → 24%

> 8…g3 offers the pawn to open lines at White's king, but 9.fxg3 just takes it, and the attack isn't worth the pawn. Stockfish prefers 8…Bxc3+ (then 9.bxc3 gxh3 10.gxh3 Nf6 11.Ng4).

After the move: 8…g3 9.fxg3 a6 10.O-O e6 11.a4 Nf6 12.Ba2 b6  
Stockfish's line: 8…Bxc3+ 9.bxc3 gxh3 10.gxh3 Nf6 11.Ng4 Nxg4 12.hxg4

**9.Qf3** · Blunder · 76% → 37%

> After 9…Bxc3+ 10.bxc3 gxh2 11.Qxf7+, you've given your knight for a pawn. 9.fxg3 was much better: it wins a pawn.

After the move: 9.Qf3 Bxc3+ 10.bxc3 gxh2 11.Qxf7+ Kd7 12.d4 Nf6 13.e5  
Stockfish's line: 9.fxg3 a6 10.O-O e6 11.a4 Nf6 12.Ba2 b6

**12.Qg7** · Mistake · 36% → 20%

> Stockfish prefers 12.d4 (then 12…cxd4 13.cxd4 Qa5+ 14.Bd2 Qa4).

After the move: 12.Qg7 Nf6 13.f4 Na5 14.Bb5+ Kc7 15.e5 Rg8 16.Qf7  
Stockfish's line: 12.d4 cxd4 13.cxd4 Qa5+ 14.Bd2 Qa4 15.c3 Nf6

**13.Bxh6** · Mistake · 18% → 8%

> Stockfish prefers 13.Bf4 (then 13…Rh7 14.Qg3 Qa5 15.Bd2 b5).

After the move: 13.Bxh6 Rh7 14.Qg6 Ne5 15.Qf5+ Kc7 16.Qf4 Nxc4 17.dxc4  
Stockfish's line: 13.Bf4 Rh7 14.Qg3 Qa5 15.Bd2 b5 16.Bd5 Qa4

## Game 7: Italian Game: Giuoco Pianissimo, Normal (White 1493, Black 1625)

**7.Ng5** · Inaccuracy · 51% → 46%

> 7.Nc3 was better: it develops another piece.

After the move: 7.Ng5 d5 8.exd5 Nxd5 9.O-O f6 10.Ne4 Nf4 11.g3  
Stockfish's line: 7.Nc3 d6 8.h3 Na5 9.a4 h6 10.Bb5+ c6

**8.Qf3** · Blunder · 47% → 12%

> 8.Nc3 was much better: it develops another piece.

After the move: 8.Qf3 d5 9.exd5 Nd4 10.Qd1 b5 11.Bb3 Nxb3 12.cxb3  
Stockfish's line: 8.Nc3 d6 9.h3 Na5 10.a3 Nxc4 11.dxc4 Nd7

**8…Nd4** · Inaccuracy · 88% → 82%

> After 9.Qd1 d5 10.exd5, you lose a pawn. Stockfish prefers 8…d5 (then 9.exd5 Nd4 10.Qd1 b5 11.Bb3).

After the move: 8…Nd4 9.Qd1 d5 10.exd5 b5 11.Bb3 Nxb3 12.cxb3 Nxd5  
Stockfish's line: 8…d5 9.exd5 Nd4 10.Qd1 b5 11.Bb3 Nxb3 12.cxb3

**9…b5** · Mistake · 83% → 73%

> 9…d5 was better: it kicks the bishop off c4 first (10.Bb3 Bg4 11.f3).

After the move: 9…b5 10.Bxf7+ Rxf7 11.Nxf7 Kxf7 12.O-O d6 13.Nc3 Bd7  
Stockfish's line: 9…d5 10.Bb3 Bg4 11.f3 Bd7 12.h4 h6 13.Nh3

**11…c6** · Inaccuracy · 72% → 63%

> A small slip. Stockfish prefers 11…d5 (then 12.O-O Bg4 13.Nf3 dxe4 14.dxe4).

After the move: 11…c6 12.O-O d6 13.a3 h6 14.Nf3 Nh5 15.Nc3 b4  
Stockfish's line: 11…d5 12.O-O Bg4 13.Nf3 dxe4 14.dxe4 Qxd1 15.Rxd1

**12.Nc3** · Mistake · 37% → 26%

> Black was already threatening 12…d5. 12.Nc3 doesn't deal with it: after 12…d5 13.O-O Bg4 14.f3 Bd7 15.f4 exf4, you lose a pawn. 12.O-O was better: it gets your king castled.

After the move: 12.Nc3 d5 13.O-O Bg4 14.f3 Bd7 15.f4 exf4 16.Qd2  
Stockfish's line: 12.O-O d6 13.a3 h6 14.Nf3 Nh5 15.Nc3 b4

**13.exd5** · Inaccuracy · 28% → 21%

> You missed 13.Qd2: it wins a pawn (13…Bg4 14.exd5 cxd5 15.h3 Bh5 16.Nxb5).

After the move: 13.exd5 Nxd5 14.Nf3 Nf4 15.O-O Re8 16.h3 b4 17.Ne2  
Stockfish's line: 13.Qd2 Bg4 14.exd5 cxd5 15.h3 Bh5 16.Nxb5 h6

**14…Nxc3** · Mistake · 82% → 66%

> 14…f5 was better: it kicks the knight off e4 first (15.Ng3 f4 16.Nge4).

After the move: 14…Nxc3 15.bxc3 f5 16.Ng3 h5 17.h4 Be6 18.Qe2 Bd5  
Stockfish's line: 14…f5 15.Ng3 f4 16.Nge4 f3 17.g3 Nb4 18.O-O

**15…Qd5** · Inaccuracy · 66% → 56%

> 15…f5 was better: it kicks the knight off e4 first (16.Ng3 h5 17.h4).

After the move: 15…Qd5 16.O-O f5 17.Ng3 f4 18.Ne4 f3 19.Re1 fxg2  
Stockfish's line: 15…f5 16.Ng3 h5 17.h4 Be6 18.Kf1 e4 19.dxe4

**21.Nc5** · Mistake · 43% → 29%

> After 21…Rd5 22.Ne4 Bxe4 23.fxe4 Rd4 24.Rad1 Rxe4, you lose a pawn. 21.Rad1 was better: it chases the rook off d3 first (21…Rdd8 22.Rxd8+ Rxd8).

After the move: 21.Nc5 Rd5 22.Ne4 Bxe4 23.fxe4 Rd4 24.Rad1 Rxe4 25.Rd7  
Stockfish's line: 21.Rad1 Rdd8 22.Rxd8+ Rxd8 23.Rc1 f6 24.Rc5 b4

**22.Nxb7** · Blunder · 31% → 10%

> After 22…Bc8 23.Rfc1 Bxb7, you've given your knight for a pawn. Stockfish prefers 22.Ne4 (then 22…Bxe4 23.fxe4 Rd4 24.Rfe1 Rd2).

After the move: 22.Nxb7 Bc8 23.Rfc1 Bxb7 24.a4 g6 25.Rc7 Bc8 26.a5  
Stockfish's line: 22.Ne4 Bxe4 23.fxe4 Rd4 24.Rfe1 Rd2 25.Red1 Rb2

**22…Ra7** · Blunder · 90% → 50%

> You missed 22…Bc8: it wins the knight (23.Rfc1 Bxb7).

After the move: 22…Ra7 23.Rad1 Rxd1 24.Rxd1 f6 25.Nc5 Rxa2 26.Rd8+ Kf7  
Stockfish's line: 22…Bc8 23.Rfc1 Bxb7 24.a4 g6 25.Rc7 Bc8 26.a5

**35…Rxa5** · Blunder · 49% → 9%

> Stockfish prefers 35…Ra6 (then 36.h4 Kc5 37.h5 Kd4 38.Ra3).

After the move: 35…Rxa5 36.Rxa5+ Kxa5 37.Ke6 Kb5 38.Kf7 g5 39.Kxf6 Kc4  
Stockfish's line: 35…Ra6 36.h4 Kc5 37.h5 Kd4 38.Ra3 h6 39.Ra4+

**37.g5** · Blunder · 90% → 53%

> You missed 37.Ke6: it forks the pawn and the pawn and wins two pawns (37…Kb5 38.Kf7 g6 39.Kxf6 Kc4 40.Kxe5).

After the move: 37.g5 fxg5 38.Kxg5 Kb4 39.Kf5 Kc4 40.Kxe5 Kd3 41.Kf5  
Stockfish's line: 37.Ke6 Kb5 38.Kf7 g6 39.Kxf6 Kc4 40.Kxe5 Kd3

**45…g5** · Blunder · 50% → 8%

> 45…Kf7 was much better: it doesn't give your opponent a passed pawn on f5.

After the move: 45…g5 46.hxg5+ Kxg5 47.Ke5 h4 48.f6 Kg6 49.Ke6 Kh5  
Stockfish's line: 45…Kf7 46.Kf3 Ke7 47.Ke3 Kf7 48.Ke4 Ke7

**46.fxg6** · Blunder · 92% → 51%

> 46.hxg5+ was much better: it gives you a passed pawn on f5.

After the move: 46.fxg6 Kxg6 47.Ke5 Kg7 48.Kf5 Kh7 49.Kg5 Kg7 50.Kxh5  
Stockfish's line: 46.hxg5+ Kxg5 47.Ke5 h4 48.f6 Kg6 49.Ke6 Kh5

## Game 8: Bishop's Opening: Ponziani Gambit (White 1100, Black 898)

**3…Nxe4** · Inaccuracy · 50% → 41%

> You missed 3…exd4: it wins a pawn.

After the move: 3…Nxe4 4.dxe5 c6 5.Qe2 Nc5 6.a3 Be7 7.Nf3 O-O  
Stockfish's line: 3…exd4 4.Nf3 Nxe4 5.Qxd4 Nf6 6.Nc3 Be7 7.Bg5

**4…Bb4+** · Mistake · 41% → 26%

> After 5.c3 Bf8 6.Bxf7+ Kxf7 7.Qd5+ Ke8 8.Qxe4, you lose a pawn. Stockfish prefers 4…c6 (then 5.Qe2 Nc5 6.a3 Be7 7.Nf3).

After the move: 4…Bb4+ 5.c3 Bf8 6.Bxf7+ Kxf7 7.Qd5+ Ke8 8.Qxe4 Qe7  
Stockfish's line: 4…c6 5.Qe2 Nc5 6.a3 Be7 7.Nf3 O-O 8.Be3

**5…Nc5** · Blunder · 27% → 4%

> White was already threatening 6.cxb4. 5…Nc5 doesn't deal with it: after 6.cxb4, you lose your bishop. 5…Bf8 was much better: it moves your bishop out of danger first.

After the move: 5…Nc5 6.cxb4 Ne6 7.Nf3 d6 8.exd6 Qxd6 9.O-O Qxd1  
Stockfish's line: 5…Bf8 6.Bxf7+ Kxf7 7.Qd5+ Ke8 8.Qxe4 Qe7 9.c4

**7.a3** · Mistake · 94% → 79%

> You missed 7.cxb4: it wins the bishop.

After the move: 7.a3 c6 8.Qd1 Ba5 9.b4 d5 10.Be2 Nbd7 11.Nf3  
Stockfish's line: 7.cxb4 Ne6 8.Nf3 d6 9.exd6 Qxd6 10.Qxd6 cxd6

**8.Qf3** · Inaccuracy · 80% → 73%

> You missed 8.Qd1: it wins the knight (8…Ba5 9.b4 d5 10.Be2 Bc7 11.bxc5).

After the move: 8.Qf3 Ba5 9.b4 d6 10.exd6 Qh4 11.Qe2 Bg4 12.Qe7  
Stockfish's line: 8.Qd1 Ba5 9.b4 d5 10.Be2 Bc7 11.bxc5 Nd7

**9.Ba2** · Blunder · 74% → 35%

> 9.exd6 was much better: it keeps the d-file next to your king closed and gives you a passed pawn on d6.

After the move: 9.Ba2 Ba5 10.b4 Nbd7 11.bxc5 Nxe5 12.Qg3 Bf5 13.Be3  
Stockfish's line: 9.exd6 Ba5 10.b4 Qh4 11.Qe2 Bg4 12.Qe7 Qh5

**10…Bb6** · Blunder · 69% → 26%

> White was already threatening 11.bxc5. 10…Bb6 doesn't deal with it: after 11.bxc5 Bxc5, you've given your knight for a pawn. 10…Nbd7 was much better: the knight covers c5, so that doesn't work.

After the move: 10…Bb6 11.bxc5 Bxc5 12.Qg3 f6 13.Be3 Nd7 14.e6 Bxe3  
Stockfish's line: 10…Nbd7 11.bxc5 Nxe5 12.Qd1 Bf5 13.Ne2 Nd3+ 14.Kf1

**12.Be3** · Inaccuracy · 76% → 66%

> A small slip. Stockfish prefers 12.Qg3 (then 12…f6 13.Nf3 fxe5 14.Bg5 Qd7).

After the move: 12.Be3 Nd7 13.Bxc5 Nxc5 14.Nd2 Re8 15.Ne2 Qg5 16.Qg3  
Stockfish's line: 12.Qg3 f6 13.Nf3 fxe5 14.Bg5 Qd7 15.O-O Bd6

**12…Qb6** · Mistake · 34% → 18%

> 12…Nd7 was better: it develops another piece.

After the move: 12…Qb6 13.Bxc5 Qxc5 14.Qe3 Qxe3+ 15.fxe3 Re8 16.Nf3 Bg4  
Stockfish's line: 12…Nd7 13.Bxc5 Nxc5 14.Nd2 Re8 15.Ne2 Qg5 16.Qg3

**13.Nh3** · Blunder · 82% → 50%

> Stockfish prefers 13.Bxc5 (then 13…Qxc5 14.Qe3 Qxe3+ 15.fxe3 Re8).

After the move: 13.Nh3 Bxe3 14.fxe3 Bxh3 15.gxh3 Nd7 16.O-O Rae8 17.Nd2  
Stockfish's line: 13.Bxc5 Qxc5 14.Qe3 Qxe3+ 15.fxe3 Re8 16.Nf3 Bg4

**14.Qxe3** · Mistake · 49% → 33%

> After 14…Qb2 15.Qd2 Qxa1 16.O-O Bxh3, you lose your rook. 14.fxe3 was better: it wins the bishop (14…Bxh3 15.gxh3).

After the move: 14.Qxe3 Qb2 15.Qd2 Qxa1 16.O-O Bxh3 17.a4 Nd7 18.Na3  
Stockfish's line: 14.fxe3 Bxh3 15.gxh3 Nd7 16.O-O Rae8 17.Nd2 Rxe5

**15.Qd3** · Blunder · 33% → 10%

> Black was already threatening 15…Bxh3. 15.Qd3 doesn't deal with it: after 15…Bxh3 16.gxh3 Nd7 17.Qd2 Qxa1, you lose your rook. 15.Qd2 was much better: it keeps your opponent's pieces away from your king.

After the move: 15.Qd3 Bxh3 16.gxh3 Nd7 17.Qd2 Qxa1 18.f4 Rae8 19.O-O  
Stockfish's line: 15.Qd2 Qxa1 16.O-O Bxh3 17.a4 Nd7 18.Na3 Qxf1+

**15…Qxa1** · Mistake · 90% → 77%

> 15…Qxa1 lets White play 16.Ng5. If you take the bishop (16…Qxa2), 17.Qxh7 is mate. Stockfish prefers 15…Bxh3 (then 16.gxh3 Nd7 17.Qd2 Qxa1 18.f4).

After the move: 15…Qxa1 16.Ng5 g6 17.Qd2 Na6 18.O-O Nc5 19.a4 Nxa4  
Stockfish's line: 15…Bxh3 16.gxh3 Nd7 17.Qd2 Qxa1 18.f4 Rae8 19.O-O

**16…Qxa2** · Blunder · 78% → 0%

> This allows mate in 1: 17.Qxh7#. 16…g6 was much better: it avoids the mate.

After the move: 16…Qxa2 17.Qxh7#  
Stockfish's line: 16…g6 17.Qd2 Na6 18.O-O Nc5 19.Nf3 Bf5 20.Qh6

## Game 9: Queen's Gambit Accepted: Central Variation, Alekhine System (White 1630, Black 1392)

**4.Nc3** · Inaccuracy · 54% → 48%

> You missed 4.e5: it wins a pawn (4…Nd5 5.Bxc4).

After the move: 4.Nc3 e5 5.Nf3 exd4 6.Qxd4 Qxd4 7.Nxd4 Bc5 8.Ndb5  
Stockfish's line: 4.e5 Nd5 5.Bxc4 Nb6 6.Bd3 g6 7.Nf3 Bg4

**4…e6** · Inaccuracy · 52% → 44%

> White was already threatening 5.Bxc4. 4…e6 doesn't deal with it: after 5.Bxc4, you lose a pawn. Stockfish prefers 4…e5 (then 5.Nf3 exd4 6.Qxd4 Qxd4 7.Nxd4).

After the move: 4…e6 5.Bxc4 c5 6.d5 exd5 7.exd5 a6 8.Bf4 Bd6  
Stockfish's line: 4…e5 5.Nf3 exd4 6.Qxd4 Qxd4 7.Nxd4 Bc5 8.Ndb5

**5…Bd6** · Blunder · 43% → 7%

> 6.e5 forks your bishop and your knight: after 6…Bxe5 7.dxe5 Qxd1+ 8.Nxd1, you've given your bishop for a pawn. Stockfish prefers 5…c5 (then 6.d5 exd5 7.exd5 a6 8.Bf4).

After the move: 5…Bd6 6.e5 Bxe5 7.dxe5 Qxd1+ 8.Nxd1 Nfd7 9.Nc3 b6  
Stockfish's line: 5…c5 6.d5 exd5 7.exd5 a6 8.Bf4 Bd6 9.Qe2+

**9…Bxf2+** · Inaccuracy · 9% → 3%

> Taking on f2 looked free, but the king on e1 defends it: after 10.Kxf2, you've given your bishop for a pawn. 9…Bxc3+ was better: it wins a pawn (10.bxc3 Qxd1+ 11.Kxd1 Rxg7).

After the move: 9…Bxf2+ 10.Kxf2 Qe7 11.Ke1 Rxg7 12.Qe2 Bd7 13.Be3 Rg4  
Stockfish's line: 9…Bxc3+ 10.bxc3 Qxd1+ 11.Kxd1 Rxg7 12.g3 Nc6 13.Nd4

**16…f5** · Blunder · 4% → 0%

> This allows mate in 2: 17.Rd8+ Kf7 18.Rf8#. 16…Bxe6 was much better: it takes the knight, and there's no mate.

After the move: 16…f5 17.Rd8+ Kf7 18.Rf8#  
Stockfish's line: 16…Bxe6 17.Bxe6 Kf8 18.Bf5 Rh6 19.Bg3 Rh5 20.Be4

**22…Kh7** · Blunder · 0% → 0%

> This allows mate in 1: 23.Rh8#. 22…g5 was much better: it avoids the mate.

After the move: 22…Kh7 23.Rh8#  
Stockfish's line: 22…g5 23.Re1 Bd7 24.Bxg5+ Kh7 25.Rxa8 Kg6 26.h4

## Game 10: Queen's Pawn Game: Accelerated London System (White 1511, Black 1428)

**5…Qd7** · Mistake · 48% → 35%

> White was already threatening 6.Bxf5. 5…Qd7 doesn't deal with it: after 6.Bxf5 Qxf5 7.Bxc7, you lose a pawn. 5…Bxd3 was better: it trades on d3 first, so your bishop on f5 can't be taken.

After the move: 5…Qd7 6.Bxf5 Qxf5 7.Bxc7 h5 8.h4 e6 9.Nd2 Rc8  
Stockfish's line: 5…Bxd3 6.Qxd3 e6 7.Nd2 Bd6 8.Ne2 Bxf4 9.Nxf4

**6.Nf3** · Mistake · 65% → 53%

> You missed 6.Bxf5: it wins a pawn (6…Qxf5 7.Bxc7).

After the move: 6.Nf3 Bxd3 7.Qxd3 e6 8.Bg3 Bd6 9.O-O Bxg3 10.hxg3  
Stockfish's line: 6.Bxf5 Qxf5 7.Bxc7 h5 8.h4 e6 9.Nd2 Rc8

**6…f6** · Mistake · 47% → 28%

> White was already threatening 7.Bxf5. 6…f6 doesn't deal with it: after 7.Bxf5 Qxf5 8.Bxc7, you lose a pawn. 6…Bxd3 was better: it trades on d3 first, so your bishop on f5 can't be taken.

After the move: 6…f6 7.Bxf5 Qxf5 8.Bxc7 Qd7 9.Bg3 h5 10.h4 Nh6  
Stockfish's line: 6…Bxd3 7.Qxd3 e6 8.Bg3 Bd6 9.O-O Bxg3 10.hxg3

**8.Nbd2** · Blunder · 71% → 50%

> You missed 8.Bxc7: it wins a pawn.

After the move: 8.Nbd2 e5 9.Bg3 h5 10.dxe5 fxe5 11.Qa4 O-O-O 12.e4  
Stockfish's line: 8.Bxc7 Qd7 9.Bg3 e6 10.Nbd2 g5 11.h4 g4

**8…g5** · Blunder · 50% → 29%

> White was already threatening 9.Bxc7. 8…g5 doesn't deal with it: after 9.Bxc7, you lose a pawn. 8…e5 was much better: it kicks the bishop off f4 first (9.Bg3 h5 10.dxe5).

After the move: 8…g5 9.Bxc7 h5 10.h4 g4 11.Ng1 Qd7 12.Bg3 e5  
Stockfish's line: 8…e5 9.Bg3 h5 10.dxe5 fxe5 11.Qa4 O-O-O 12.e4

**9.Bg3** · Mistake · 71% → 57%

> You missed 9.Bxc7: it wins a pawn.

After the move: 9.Bg3 e5 10.dxe5 fxe5 11.Qb1 e4 12.Nd4 Nxd4 13.exd4  
Stockfish's line: 9.Bxc7 h5 10.h4 g4 11.Ng1 Qd7 12.Bg3 e5

**9…h5** · Inaccuracy · 43% → 33%

> After 10.Bxc7, you lose a pawn. Stockfish prefers 9…e5 (then 10.dxe5 fxe5 11.Qb1 e4 12.Nd4).

After the move: 9…h5 10.Bxc7 Qd7 11.Bb6 e6 12.h3 Nge7 13.Qc2 Nc8  
Stockfish's line: 9…e5 10.dxe5 fxe5 11.Qb1 e4 12.Nd4 Nxd4 13.exd4

**10.h3** · Mistake · 67% → 53%

> You missed 10.Bxc7: it wins a pawn.

After the move: 10.h3 e5 11.dxe5 h4 12.Bh2 fxe5 13.c4 d4 14.exd4  
Stockfish's line: 10.Bxc7 Qd7 11.Bb6 e6 12.h3 Nge7 13.Qc2 Nc8

**10…g4** · Blunder · 47% → 24%

> 10…g4 offers the pawn to open lines at White's king, but 11.hxg4 just takes it, and the attack isn't worth the pawn. Stockfish prefers 10…e5 (then 11.dxe5 h4 12.Bh2 fxe5 13.c4).

After the move: 10…g4 11.hxg4 Qxg4 12.Bxc7 e5 13.dxe5 Qd7 14.Bb6 fxe5  
Stockfish's line: 10…e5 11.dxe5 h4 12.Bh2 fxe5 13.c4 d4 14.exd4

**12.Qb3** · Blunder · 77% → 56%

> You missed 12.Bxc7: it wins a pawn.

After the move: 12.Qb3 O-O-O 13.O-O-O Nh6 14.Rh4 Qg6 15.Qc2 Qxc2+ 16.Kxc2  
Stockfish's line: 12.Bxc7 Nh6 13.Qb3 Qd7 14.Bb6 Ng4 15.Nh2 Nxh2

**13…e5** · Mistake · 45% → 27%

> 13…e6 was better: it keeps the d-file next to your king closed.

After the move: 13…e5 14.cxd5 Na5 15.Qa4 Rxd5 16.Nxe5 fxe5 17.Qe8+ Rd8  
Stockfish's line: 13…e6 14.Rh4 Qg6 15.cxd5 exd5 16.Rh3 Nh6 17.Nh4

**14.dxe5** · Inaccuracy · 73% → 64%

> 14.cxd5 was better: it keeps the d-file next to your king closed.

After the move: 14.dxe5 d4 15.Rh4 dxe3 16.Rxg4 exd2+ 17.Nxd2 hxg4 18.O-O-O  
Stockfish's line: 14.cxd5 Na5 15.Qa4 Rxd5 16.Nxe5 fxe5 17.Qe8+ Rd8

**16…Nxe5** · Mistake · 22% → 6%

> Taking on e5 looked free, but the knight on c4 defends it: after 17.Ncxe5 fxe5 18.Nxe5 Qg7 19.Qxb4, you lose your bishop. 16…h4 was better: it opens the h-file for your rook.

After the move: 16…Nxe5 17.Ncxe5 fxe5 18.Nxe5 Qg7 19.Qxb4 Nf6 20.Rh4 Ng4  
Stockfish's line: 16…h4 17.Rxh4 Rxh4 18.Bxh4 Nh6 19.Bxf6 Rg8 20.Ke2

**19.Rc1** · Inaccuracy · 94% → 86%

> You missed 19.Rh4: it skewers the queen, winning the bishop behind it and wins the bishop (19…Re7 20.Qxb4 Qxb4 21.Rxb4).

After the move: 19.Rc1 Bd6 20.Bxd6 Rxd6 21.Rh4 Qg6 22.Ne5 Qe6 23.Qxe6+  
Stockfish's line: 19.Rh4 Re7 20.Qxb4 Qxb4 21.Rxb4 Rd5 22.Bc3 Red7

**21.Qxg8+** · Blunder · 85% → 5%

> Taking on g8 looked free, but the queen on g4 defends it: after 21…Qxg8, you've given your queen for a knight. 21.Rh4 was much better: it chases the queen off g4 first (21…Qg6 22.Rb4 Rd3).

After the move: 21.Qxg8+ Qxg8 22.b3 Qd8 23.Nd4 h4 24.Kg1 h3 25.g3  
Stockfish's line: 21.Rh4 Qg6 22.Rb4 Rd3 23.Rf4 Rd8 24.Qc2 Qxc2

## Game 11: Ruy Lopez: Alapin Defense (White 1265, Black 423)

**4.a3** · Inaccuracy · 59% → 53%

> 4.c3 was better: it kicks the bishop off b4 first (4…Ba5 5.a4 a6).

After the move: 4.a3 Ba5 5.Bxc6 bxc6 6.O-O d6 7.c4 Bb6 8.d4  
Stockfish's line: 4.c3 Ba5 5.a4 a6 6.Bxc6 dxc6 7.O-O Qd6

**4…Nf6** · Blunder · 47% → 6%

> White was already threatening 5.axb4. 4…Nf6 doesn't deal with it: after 5.axb4 Nxb4, you've given your bishop for a pawn. 4…Ba5 was much better: it moves your bishop out of danger first.

After the move: 4…Nf6 5.axb4 Nxb4 6.c3 Nc6 7.Bxc6 bxc6 8.O-O d6  
Stockfish's line: 4…Ba5 5.Bxc6 bxc6 6.O-O d6 7.c4 Bb6 8.d4

**25…Ne5** · Blunder · 1% → 0%

> This allows mate in 7, starting with 26.Qxe8+. 25…Kg7 was much better: the king covers f7 and f8 and g8 and h7, and there's no mate.

After the move: 25…Ne5 26.Qxe8+ Kg7 27.Bxf7 Nxf7 28.Qf8+ Kg6 29.Qg8+ Kh5  
Stockfish's line: 25…Kg7 26.d4 Kh7 27.Bxf7 Qxf7 28.Qa6 g4 29.Nf4

## Game 12: Italian Game (White 1486, Black 1545)

**3…f6** · Mistake · 47% → 32%

> 3…Nf6 was better: it develops another piece.

After the move: 3…f6 4.d4 d6 5.O-O g6 6.Be3 Bh6 7.a4 Bg4  
Stockfish's line: 3…Nf6 4.d3 Bc5 5.O-O d6 6.c3 O-O 7.h3

**4.d3** · Inaccuracy · 68% → 59%

> A small slip. Stockfish prefers 4.d4 (then 4…d6 5.O-O g6 6.Be3 Bh6).

After the move: 4.d3 Nge7 5.d4 exd4 6.Nxd4 Nxd4 7.Qxd4 Nc6 8.Qd1  
Stockfish's line: 4.d4 d6 5.O-O g6 6.Be3 Bh6 7.a4 Bg4

**5.Be3** · Inaccuracy · 62% → 56%

> A small slip. Stockfish prefers 5.Nh4 (then 5…Kf8 6.a4 d6 7.Nc3 g5).

After the move: 5.Be3 Bxe3 6.fxe3 Nge7 7.d4 d5 8.Bxd5 Nxd5 9.exd5  
Stockfish's line: 5.Nh4 Kf8 6.a4 d6 7.Nc3 g5 8.Nf5 h5

**5…Nd4** · Blunder · 44% → 14%

> After 6.Nxe5, you lose a pawn. 5…Bxe3 was much better: it keeps the e-file in front of your king closed.

After the move: 5…Nd4 6.Nxe5 d5 7.Bxd4 Bxd4 8.Qh5+ g6 9.Nxg6 hxg6  
Stockfish's line: 5…Bxe3 6.fxe3 Nge7 7.d4 d5 8.Bxd5 Nxd5 9.exd5

**6.Nxd4** · Inaccuracy · 86% → 80%

> You missed 6.Nxe5: it wins a pawn.

After the move: 6.Nxd4 Bxd4 7.Bxd4 exd4 8.Qh5+ g6 9.Qd5 Qe7 10.O-O  
Stockfish's line: 6.Nxe5 d5 7.Bxd4 Bxd4 8.Qh5+ g6 9.Nxg6 hxg6

**8.c3** · Inaccuracy · 79% → 69%

> You missed 8.Qh5+: it wins a pawn (8…g6 9.Qd5 Qe7 10.O-O Nh6 11.Qxd4).

After the move: 8.c3 Ne7 9.O-O Nc6 10.a4 d6 11.a5 a6 12.Qb3  
Stockfish's line: 8.Qh5+ g6 9.Qd5 Qe7 10.O-O Nh6 11.Qxd4 d6

**11…Be6** · Mistake · 33% → 14%

> After 12.Qb3 Bxc4 13.Qxb7 Rd8 14.dxc4, you lose a pawn. 11…c6 was better: it wins a pawn (12.d4 Nh6 13.e5 dxe5).

After the move: 11…Be6 12.Qb3 Bxc4 13.Qxb7 Rd8 14.dxc4 c5 15.Qb5+ Kf7  
Stockfish's line: 11…c6 12.d4 Nh6 13.e5 dxe5 14.Re1 Nf5 15.dxe5

**12.Bxe6** · Mistake · 86% → 68%

> You missed 12.Qb3: it wins a pawn (12…Bxc4 13.Qxb7 Rd8 14.dxc4).

After the move: 12.Bxe6 Qxe6 13.Nd5 Qd7 14.Qh5+ g6 15.Qf3 O-O-O 16.Nxf6  
Stockfish's line: 12.Qb3 Bxc4 13.Qxb7 Rd8 14.dxc4 c5 15.Qb5+ Kf7

**13.Qf3** · Inaccuracy · 66% → 60%

> You missed 13.Nd5: it wins a pawn (13…Qd7 14.Qh5+ g6 15.Qf3 O-O-O 16.Nxf6).

After the move: 13.Qf3 Nh6 14.Nd5 Qf7 15.d4 O-O 16.Nf4 g5 17.Ne2  
Stockfish's line: 13.Nd5 Qd7 14.Qh5+ g6 15.Qf3 O-O-O 16.Nxf6 Qg7

**13…Ne7** · Inaccuracy · 40% → 33%

> After 14.Qh5+ g6 15.Qb5+ Kf7 16.Qxb7, you lose a pawn. Stockfish prefers 13…Nh6 (then 14.Nd5 Qf7 15.d4 O-O 16.Nf4).

After the move: 13…Ne7 14.Qh5+ g6 15.Qb5+ Kf7 16.Qxb7 c5 17.Qa6 Rhb8  
Stockfish's line: 13…Nh6 14.Nd5 Qf7 15.d4 O-O 16.Nf4 g5 17.Ne2

**14.a4** · Mistake · 67% → 54%

> You missed 14.Qh5+: it wins a pawn (14…g6 15.Qb5+ Kf7 16.Qxb7).

After the move: 14.a4 O-O 15.d4 f5 16.Rae1 fxe4 17.Qxe4 Qxe4 18.Rxe4  
Stockfish's line: 14.Qh5+ g6 15.Qb5+ Kf7 16.Qxb7 c5 17.Qa6 Rhb8

**17…Rac8** · Inaccuracy · 48% → 41%

> 17…Rae8 was better: it puts your rook on the open e-file.

After the move: 17…Rac8 18.Rfe1 Qd7 19.b3 c6 20.d4 h6 21.Re2 Rfe8  
Stockfish's line: 17…Rae8 18.b4 Qd7 19.b5 b6 20.Rc4 Re7 21.Re4

**18.b4** · Inaccuracy · 59% → 54%

> 18.Rfe1 was better: it puts your rook on the open e-file.

After the move: 18.b4 Qd7 19.a5 Rfe8 20.Rfe1 Re5 21.d4 Rxe1+ 22.Rxe1  
Stockfish's line: 18.Rfe1 Qd7 19.b3 c6 20.d4 h6 21.Re2 Rfe8

**20.a5** · Mistake · 52% → 42%

> Black was already threatening 20…Qxd5. 20.a5 doesn't deal with it: after 20…Qxd5, you lose a pawn. 20.Rfe1 was better: it puts your rook on the open e-file.

After the move: 20.a5 Qxd5 21.Qg4 f5 22.Qh4 h6 23.a6 Qxb5 24.axb7  
Stockfish's line: 20.Rfe1 Qxd5 21.Qxd5+ Rxd5 22.Re7 Rc5 23.Rxc5 dxc5

**20…Rxd5** · Inaccuracy · 58% → 50%

> 20…Qxd5 was better: it puts your rook on the open e-file.

After the move: 20…Rxd5 21.Rb1 Qh5 22.g4 Qg5 23.a6 bxa6 24.h4 Qe5  
Stockfish's line: 20…Qxd5 21.Qg4 f5 22.Qh4 h6 23.a6 Qxb5 24.axb7

**21.b6** · Inaccuracy · 50% → 41%

> A small slip. Stockfish prefers 21.Rb1 (then 21…Qh5 22.g4 Qg5 23.a6 bxa6).

After the move: 21.b6 axb6 22.axb6 c6 23.Rfe1 Re8 24.Re4 f5 25.Re2  
Stockfish's line: 21.Rb1 Qh5 22.g4 Qg5 23.a6 bxa6 24.h4 Qe5

**23…Rb5** · Inaccuracy · 60% → 53%

> A small slip. Stockfish prefers 23…Re8 (then 24.Rxe8+ Qxe8 25.Qf4 Kf7 26.Qd2).

After the move: 23…Rb5 24.Qf4 Rd8 25.d4 h6 26.Re3 Rxb6 27.Rce1 Rb5  
Stockfish's line: 23…Re8 24.Rxe8+ Qxe8 25.Qf4 Kf7 26.Qd2 Qd8 27.Rb1

**24.Rb1** · Inaccuracy · 47% → 42%

> 24.Qf4 was better: it keeps your pieces active (43 moves instead of 23).

After the move: 24.Rb1 Rxb1 25.Rxb1 Re8 26.Ra1 Qb3 27.Qh5 g6 28.Qg4  
Stockfish's line: 24.Qf4 Rd8 25.d4 h6 26.Re3 Rxb6 27.Rce1 Rb5

**27.Qf4** · Blunder · 41% → 18%

> After 27…Qxd3, you lose a pawn. 27.Qg4 was much better: it doesn't give your opponent a passed pawn on c6.

After the move: 27.Qf4 Qxd3 28.Kh2 Qd5 29.Ra7 c5 30.Qa4 Kf7 31.Qd7+  
Stockfish's line: 27.Qg4 Qxb6 28.Qd7 Kf8 29.Qxd6+ Kf7 30.Qd7+ Re7

**27…Qb2** · Inaccuracy · 82% → 72%

> You missed 27…Qxd3: it wins a pawn.

After the move: 27…Qb2 28.Rd1 Qc2 29.Qc4+ Qxc4 30.dxc4 Rd8 31.h4 d5  
Stockfish's line: 27…Qxd3 28.Kh2 Qd5 29.Ra7 c5 30.Qa4 Kf7 31.Qd7+

**31…Rd8** · Inaccuracy · 62% → 53%

> 31…Qb3 was better: it keeps your pieces active (42 moves instead of 27) and puts your rook on the open e-file.

After the move: 31…Rd8 32.Qe7 h6 33.Re1 Rd5 34.Qe8+ Kh7 35.Qf7 Qxd4  
Stockfish's line: 31…Qb3 32.Qc7 h6 33.Ra1 Qb2 34.Rd1 Qb4 35.Kh2

**33.Rd1** · Inaccuracy · 48% → 40%

> A small slip. Stockfish prefers 33.d5 (then 33…h6 34.dxc6 Qxc6 35.Qxc6 bxc6).

After the move: 33.Rd1 h6 34.Qe4 Qc7 35.Ra1 Qd6 36.Rb1 Qd7 37.g3  
Stockfish's line: 33.d5 h6 34.dxc6 Qxc6 35.Qxc6 bxc6 36.Rb1 Rc8

**33…Qa7** · Inaccuracy · 60% → 51%

> A small slip. Stockfish prefers 33…h6 (then 34.Qe4 Qc7 35.Ra1 Qd6 36.Rb1).

After the move: 33…Qa7 34.Qf7 Qa8 35.Re1 b5 36.Re7 Rg8 37.Kh2 Qd8  
Stockfish's line: 33…h6 34.Qe4 Qc7 35.Ra1 Qd6 36.Rb1 Qd7 37.g3

**35.Rxd5** · Mistake · 48% → 37%

> Stockfish prefers 35.Qf7 (then 35…Qa8 36.Rb1 b6 37.Rxb6 Qa1+).

After the move: 35.Rxd5 Qb8 36.Rxd8+ Qxd8 37.Qb3 Qd7 38.g4 h6 39.f3  
Stockfish's line: 35.Qf7 Qa8 36.Rb1 b6 37.Rxb6 Qa1+ 38.Kh2 Qe5+

**35…Rxd5** · Blunder · 63% → 0%

> This allows a back-rank mate in 1: 36.Qe8#. 35…Qb8 was much better: it avoids the mate.

After the move: 35…Rxd5 36.Qe8#  
Stockfish's line: 35…Qb8 36.Rxd8+ Qxd8 37.Qb3 Qd7 38.g4 h6 39.f3

## Game 13: Bishop's Opening: Boi Variation (White 1183, Black 1497)

**6…Nd4** · Inaccuracy · 48% → 42%

> A small slip. Stockfish prefers 6…d6 (then 7.Nc3 h6 8.Qg3 Nge7 9.Be3).

After the move: 6…Nd4 7.Nxd4 Qxg5 8.Bxg5 Bxd4 9.Nc3 c6 10.a4 a5  
Stockfish's line: 6…d6 7.Nc3 h6 8.Qg3 Nge7 9.Be3 Be6 10.Bxc5

**9…Ng4** · Blunder · 46% → 16%

> After 10.Nd5 Rb8 11.Nxc7+, you lose a pawn. Stockfish prefers 9…d6 (then 10.Bg5 Bxc3+ 11.bxc3 Nd7 12.Bh6).

After the move: 9…Ng4 10.Nd5 Rb8 11.Nxc7+ Kd8 12.Nd5 b5 13.Bb3 Bb7  
Stockfish's line: 9…d6 10.Bg5 Bxc3+ 11.bxc3 Nd7 12.Bh6 Nc5 13.Rb1

**10.O-O** · Blunder · 84% → 60%

> You missed 10.Nd5: it wins a pawn (10…Rb8 11.Nxc7+).

After the move: 10.O-O c6 11.Ne2 Bb6 12.a4 O-O 13.a5 Bc5 14.c3  
Stockfish's line: 10.Nd5 Rb8 11.Nxc7+ Kd8 12.Nd5 b5 13.Bb3 Bb7

**10…d6** · Mistake · 40% → 27%

> Stockfish prefers 10…c6 (then 11.Ne2 Bb6 12.a4 O-O 13.a5).

After the move: 10…d6 11.Nd5 Kd7 12.c3 Bc5 13.b4 Bxf2+ 14.Rxf2 Nxf2  
Stockfish's line: 10…c6 11.Ne2 Bb6 12.a4 O-O 13.a5 Bc5 14.c3

**11…Bb6** · Mistake · 27% → 10%

> After 12.h3 h5 13.Nxb6 axb6 14.hxg4 hxg4, you've given your knight for a pawn. Stockfish prefers 11…Kd7 (then 12.h3 c6 13.hxg4 cxd5 14.Bxd5).

After the move: 11…Bb6 12.h3 h5 13.Nxb6 axb6 14.hxg4 hxg4 15.f4 gxf3  
Stockfish's line: 11…Kd7 12.h3 c6 13.hxg4 cxd5 14.Bxd5 Ke7 15.c3

**12.Nxb6** · Mistake · 90% → 71%

> You missed 12.h3: it wins Black's knight for a pawn (12…h5 13.Nxb6 axb6 14.hxg4 hxg4).

After the move: 12.Nxb6 axb6 13.h3 Nf6 14.f4 Nd7 15.f5 b5 16.Bxb5  
Stockfish's line: 12.h3 h5 13.Nxb6 axb6 14.hxg4 hxg4 15.f4 gxf3

**14.Bg5** · Mistake · 72% → 54%

> After 14…Nh5 15.Bh6 Nf4 16.Kh2 Rg8 17.g3 Nxh3, you lose a pawn. 14.f4 was better: it wins a pawn (14…Nd7 15.f5 b5 16.Bxb5).

After the move: 14.Bg5 Nh5 15.Bh6 Nf4 16.Kh2 Rg8 17.g3 Nxh3 18.f4  
Stockfish's line: 14.f4 Nd7 15.f5 b5 16.Bxb5 Ke7 17.fxg6 hxg6

**14…Ke7** · Blunder · 46% → 10%

> After 15.f4 h6 16.Bxf6+ Kxf6 17.fxe5+ Kxe5 18.Rxf7, you lose a pawn. 14…Nh5 was much better: it moves your knight out of danger first.

After the move: 14…Ke7 15.f4 h6 16.Bxf6+ Kxf6 17.fxe5+ Kxe5 18.Rxf7 b5  
Stockfish's line: 14…Nh5 15.Bh6 Nf4 16.Kh2 Rg8 17.g3 Nxh3 18.f4

**15.Rad1** · Mistake · 90% → 72%

> You missed 15.f4: it wins a pawn (15…h6 16.Bxf6+ Kxf6 17.fxe5+ Kxe5 18.Rxf7).

After the move: 15.Rad1 b5 16.Bb3 Be6 17.f4 h6 18.Bxf6+ Kxf6 19.fxe5+  
Stockfish's line: 15.f4 h6 16.Bxf6+ Kxf6 17.fxe5+ Kxe5 18.Rxf7 b5

**17.d4** · Blunder · 74% → 49%

> You missed 17.f4: it wins a pawn (17…Be6 18.fxe5+).

After the move: 17.d4 b5 18.dxe5+ dxe5 19.Bb3 Be6 20.Bxe6 Kxe6 21.a3  
Stockfish's line: 17.f4 Be6 18.fxe5+ Ke7 19.exd6+ Kxd6 20.Bxe6 Kxe6

**20.Rfe1** · Blunder · 51% → 31%

> Black was already threatening 20…Rxa2. 20.Rfe1 doesn't deal with it: after 20…Rxa2, you lose a pawn. 20.a3 was much better: it moves your pawn out of the way.

After the move: 20.Rfe1 Rxa2 21.f4+ Ke6 22.Rb1 Rha8 23.Kf2 R8a4 24.Re2  
Stockfish's line: 20.a3 Ra5 21.c3 Rc5 22.Rd4 Ke6 23.f4 f6

**23.Rdd1** · Mistake · 25% → 13%

> Black was already threatening 23…R8a4. 23.Rdd1 doesn't deal with it: after 23…R8a4 24.Rd2 Rb4 25.b3 Rxe4, you lose a pawn. Stockfish prefers 23.f4 (then 23…R8a4 24.f5+ gxf5 25.Rxf5 Rb4).

After the move: 23.Rdd1 R8a4 24.Rd2 Rb4 25.b3 Rxe4 26.f3 Re5 27.g4  
Stockfish's line: 23.f4 R8a4 24.f5+ gxf5 25.Rxf5 Rb4 26.Rh5 Rbxb2

**28.Ke1** · Blunder · 7% → 0%

> This allows mate in 1: 28…Rae2#. 28.Kg1 was much better: it avoids the mate.

After the move: 28.Ke1 Rae2#  
Stockfish's line: 28.Kg1 Rg2+ 29.Kh1 Rh2+ 30.Kg1 Rag2+ 31.Kf1 Kf6

## Game 14: Italian Game: Giuoco Piano (White 1647, Black 1678)

**17.Rac1** · Blunder · 51% → 14%

> Black was already threatening 17…b5, which forks your knight and your bishop. 17.Rac1 doesn't deal with it: after 17…b5 18.Bb3 bxa4 19.Bxa4, you've given your knight for a pawn. 17.Nc3 was much better: it moves your knight out of danger first.

After the move: 17.Rac1 b5 18.Bb3 bxa4 19.Bxa4 Qe7 20.b4 Bb6 21.Bc6  
Stockfish's line: 17.Nc3 Qe7 18.Ne2 Bc5 19.Rac1 Bg6 20.Bd3 h5

**21…Qe7** · Blunder · 84% → 51%

> After 22.g4 Bxg4 23.fxg4, you've given your bishop for a pawn. 21…Qh4 was much better: the queen covers g4, so that doesn't work.

After the move: 21…Qe7 22.g4 Bxg4 23.fxg4 Rad8 24.Qd3 Rd6 25.Qg3 Qg5  
Stockfish's line: 21…Qh4 22.d6 Rad8 23.d7 Kh7 24.Qd5 Qe7 25.Rd1

**23.Rfc1** · Blunder · 49% → 29%

> Stockfish prefers 23.Qd5 (then 23…Rad8 24.Qc4 Rc8 25.Qd5 Be3).

After the move: 23.Rfc1 Rab8 24.g4 Bg6 25.Qd5 cxd6 26.Rxd6 Qe7 27.Rxg6  
Stockfish's line: 23.Qd5 Rad8 24.Qc4 Rc8 25.Qd5 Be3 26.dxc7 Rxc7

**23…Rfc8** · Mistake · 71% → 55%

> 23…Rab8 was better: it puts your rook on the open b-file.

After the move: 23…Rfc8 24.g4 Bg6 25.Bd5 Kh7 26.R1c2 cxd6 27.Rxb6 Rxc2  
Stockfish's line: 23…Rab8 24.g4 Bg6 25.Qd5 cxd6 26.Rxd6 Qe7 27.Rxg6

**24.Qc2** · Blunder · 45% → 15%

> 24.g4 was much better: it kicks the bishop off h5 first (24…Bg6 25.Bd5 Kh7).

After the move: 24.Qc2 Be3 25.Rxc7 Bxc1 26.Rxd7 Rxc2 27.Bxc2 Kf8 28.g4  
Stockfish's line: 24.g4 Bg6 25.Bd5 Kh7 26.R1c2 cxd6 27.Rxb6 Rxc2

**24…Bd4** · Blunder · 85% → 50%

> After 25.Rxc7 Rxc7 26.dxc7, you lose a pawn. Stockfish prefers 24…Be3 (then 25.Rxc7 Bxc1 26.Rxd7 Rxc2 27.Bxc2).

After the move: 24…Bd4 25.Rxc7 Rxc7 26.dxc7 Rc8 27.Qc6 Qxc6 28.Rxc6 Kf8  
Stockfish's line: 24…Be3 25.Rxc7 Bxc1 26.Rxd7 Rxc2 27.Bxc2 Kf8 28.g4

**25.dxc7** · Blunder · 50% → 14%

> 25.Rxc7 was much better: it gives you a passed pawn on d6 and opens the c-file for your rook.

After the move: 25.dxc7 Ra7 26.g4 Bg6 27.Kg2 Kh7 28.Qc4 Bxe4 29.fxe4  
Stockfish's line: 25.Rxc7 Rxc7 26.dxc7 Rc8 27.Qc6 Qxc6 28.Rxc6 Kf8

**25…Kh7** · Inaccuracy · 86% → 77%

> A small slip, and you're still clearly better. Stockfish prefers 25…Ra7 (then 26.g4 Bg6 27.Kg2 Kh7 28.Qc4).

After the move: 25…Kh7 26.Qc4 Ra7 27.g4 Bg6 28.Rc2 h5 29.h3 Be3  
Stockfish's line: 25…Ra7 26.g4 Bg6 27.Kg2 Kh7 28.Qc4 Bxe4 29.fxe4

**27.Rb1** · Inaccuracy · 14% → 7%

> 27…Raxc7 pins your rook on c6 to your queen: after 28.Rxc7 Rxc7, you lose a pawn. 27.g4 was better: it kicks the bishop off h5 first (27…Bg6 28.Qc4 Qe7).

After the move: 27.Rb1 Raxc7 28.Rxc7 Rxc7 29.Qd2 Qc8 30.g4 Bg6 31.h4  
Stockfish's line: 27.g4 Bg6 28.Qc4 Qe7 29.Kg2 Rb7 30.Rc2 Rb1

## Game 15: Italian Game: Classical Variation (White 1492, Black 1473)

**10…Bxa1** · Blunder · 38% → 8%

> 10…d5 was much better: it keeps the f-file next to your king closed.

After the move: 10…Bxa1 11.Bxf7+ Kf8 12.Bg5 Nxd4 13.Qa3+ Kxf7 14.Bxd8 Rxd8  
Stockfish's line: 10…d5 11.Qxc3 dxc4 12.d5 Ne7 13.Bh6 Rg8 14.Bg5

**13.Qb4+** · Blunder · 92% → 12%

> You missed 13.Qa3+: it wins Black's queen for a bishop (13…Kxf7 14.Bxd8 Rxd8 15.Ng5+ Ke8 16.Rxa1).

After the move: 13.Qb4+ c5 14.Qxc5+ d6 15.Qd5 Nxf3+ 16.gxf3 Bf6 17.Bf4  
Stockfish's line: 13.Qa3+ Kxf7 14.Bxd8 Rxd8 15.Ng5+ Ke8 16.Rxa1 h6

**27.Rc8** · Blunder · 11% → 0%

> This allows mate in 2: 27…Rd1+ 28.Kh2 Rh1#. 27.Rxd7+ was much better: the rook covers d1, and there's no mate.

After the move: 27.Rc8 Rd1+ 28.Kh2 Rh1#  
Stockfish's line: 27.Rxd7+ Kxd7 28.f4 Ke6 29.Kf2 Bc6 30.Ke3 Kd5

**27…Bd5** · Mistake · 100% → 89%

> You had a forced mate in 2: 27…Rd1+ 28.Kh2 Rh1#.

After the move: 27…Bd5 28.a4 Bb7 29.Rc1 Kd6 30.a5 Re7 31.g4 Bc6  
Stockfish's line: 27…Rd1+ 28.Kh2 Rh1#

**29.Rxh7** · Blunder · 13% → 0%

> This allows mate in 2: 29…Rd1+ 30.Kh2 Rh1#. 29.g4 was much better: it avoids the mate.

After the move: 29.Rxh7 Rd1+ 30.Kh2 Rh1#  
Stockfish's line: 29.g4 h6 30.Rg8 Kf6 31.Rf8+ Rf7 32.Re8 Bd5

## Game 16: Scandinavian Defense: Blackburne Gambit (White 1263, Black 1660)

**8…Rc8** · Inaccuracy · 43% → 34%

> A small slip. Stockfish prefers 8…Be7 (then 9.Be3 Rc8 10.h3 Bh5 11.O-O).

After the move: 8…Rc8 9.Ne4 Be7 10.Nxf6+ Bxf6 11.Bxf6 Qxf6 12.c3 O-O  
Stockfish's line: 8…Be7 9.Be3 Rc8 10.h3 Bh5 11.O-O O-O 12.Nh4

**9.h3** · Inaccuracy · 66% → 60%

> A small slip. Stockfish prefers 9.Ne4 (then 9…Be7 10.Nxf6+ Bxf6 11.Bxf6 Qxf6).

After the move: 9.h3 Bxf3 10.Bxf3 Qb6 11.Bxf6 gxf6 12.Bxc6+ bxc6 13.O-O  
Stockfish's line: 9.Ne4 Be7 10.Nxf6+ Bxf6 11.Bxf6 Qxf6 12.c3 O-O

**9…Bh5** · Inaccuracy · 40% → 33%

> A small slip. Stockfish prefers 9…Bxf3 (then 10.Bxf3 Qb6 11.Bxf6 gxf6 12.Bxc6+).

After the move: 9…Bh5 10.Ne4 Qa5+ 11.Bd2 Qd5 12.Nxf6+ gxf6 13.c4 Qe4  
Stockfish's line: 9…Bxf3 10.Bxf3 Qb6 11.Bxf6 gxf6 12.Bxc6+ bxc6 13.O-O

**10.g4** · Mistake · 67% → 53%

> Stockfish prefers 10.Ne4 (then 10…Qa5+ 11.Bd2 Qd5 12.Nxf6+ gxf6).

After the move: 10.g4 Bg6 11.O-O Bb8 12.Re1 O-O 13.Bd3 Bxd3 14.Qxd3  
Stockfish's line: 10.Ne4 Qa5+ 11.Bd2 Qd5 12.Nxf6+ gxf6 13.c4 Qe4

**11.Nh4** · Mistake · 54% → 43%

> 11.Bd3 was better: it keeps your pieces active (45 moves instead of 34).

After the move: 11.Nh4 Bb4 12.a3 Bxc3+ 13.bxc3 Qd5 14.Nf3 Na5 15.Bxf6  
Stockfish's line: 11.Bd3 Ne7 12.a3 Qb6 13.Rb1 Bb8 14.Ne5 Bxd3

**11…Qa5** · Inaccuracy · 57% → 48%

> A small slip. Stockfish prefers 11…Bb4 (then 12.a3 Bxc3+ 13.bxc3 Qd5 14.Nf3).

After the move: 11…Qa5 12.Bxf6 gxf6 13.d5 Ne5 14.O-O Qb4 15.Nb5 Bxc2  
Stockfish's line: 11…Bb4 12.a3 Bxc3+ 13.bxc3 Qd5 14.Nf3 Na5 15.Bxf6

**13.h4** · Mistake · 49% → 38%

> After 13…Ba3 14.Bc1 Bb4 15.Kf1 Bxc3 16.bxc3 Qxc3, you lose a pawn. Stockfish prefers 13.Bxf6 (then 13…gxf6 14.d5 Ne5 15.a3 Qb6).

After the move: 13.h4 Ba3 14.Bc1 Bb4 15.Kf1 Bxc3 16.bxc3 Qxc3 17.Rb1  
Stockfish's line: 13.Bxf6 gxf6 14.d5 Ne5 15.a3 Qb6 16.Na4 Qc7

**13…Ne4** · Mistake · 62% → 50%

> You missed 13…Ba3: it wins a pawn (14.Bc1 Bb4 15.Kf1 Bxc3 16.bxc3 Qxc3).

After the move: 13…Ne4 14.Bd2 Nxd2 15.Qxd2 O-O 16.Rd1 Rfd8 17.Qe3 Ne7  
Stockfish's line: 13…Ba3 14.Bc1 Bb4 15.Kf1 Bxc3 16.bxc3 Qxc3 17.Rb1

**17.Qd3** · Mistake · 51% → 31%

> Black was already threatening 17…Nxd4. 17.Qd3 doesn't deal with it: after 17…Nxd4, you lose a pawn. 17.Rd1 was better: it keeps the d-file next to your king closed.

After the move: 17.Qd3 Nxd4 18.Kf1 Nxe2 19.Qxe2 Bxc3 20.bxc3 O-O 21.Rh3  
Stockfish's line: 17.Rd1 Be7 18.Qe3 Qb6 19.d5 Qxe3 20.fxe3 exd5

**18.Qb5+** · Blunder · 31% → 3%

> This puts your queen on b5 where it can be taken: after 18…Nxb5 19.Bxb5+ Qxb5 20.axb4 Qxb4 21.Rxa7 Qxg4, you've given your queen and a pawn for a bishop. 18.Kf1 was much better: it keeps your pieces active (44 moves instead of 23).

After the move: 18.Qb5+ Nxb5 19.Bxb5+ Qxb5 20.axb4 Qxb4 21.Rxa7 Qxg4 22.Ra1  
Stockfish's line: 18.Kf1 Nxe2 19.Qxe2 Bxc3 20.bxc3 O-O 21.Rh3 Rd5

## Game 17: Four Knights Game: Italian Variation (White 1275, Black 1722)

**6.Nc3** · Blunder · 49% → 26%

> After 6…dxc4, you lose your bishop. 6.Bd3 was much better: it moves your bishop out of danger first.

After the move: 6.Nc3 dxc4 7.Qe2 Be6 8.b3 Bb4 9.Bb2 f6 10.bxc4  
Stockfish's line: 6.Bd3 dxe4 7.Bxe4 Bd6 8.O-O Bg4 9.Re1 O-O

**12.d5** · Mistake · 23% → 11%

> 12.d5 offers the pawn to open lines at Black's king, but 12…Bxd5 just takes it, and the attack isn't worth the pawn. Stockfish prefers 12.dxe5 (then 12…Qxd1 13.Rxd1 Rxd1+ 14.Nxd1 fxe5).

After the move: 12.d5 Bxd5 13.Be3 Bb4 14.Rc1 Kb8 15.h3 Bxc3 16.Rxc3  
Stockfish's line: 12.dxe5 Qxd1 13.Rxd1 Rxd1+ 14.Nxd1 fxe5 15.Nc3 Bb4

**16.Bd2** · Inaccuracy · 9% → 4%

> This puts your bishop on d2 where it can be taken: after 16…Bxd2 17.Nxd2 Qxd2, you lose your knight. Stockfish prefers 16.Rf1 (then 16…e4 17.Qxd5 Rxd5 18.Ne1 Rhd8).

After the move: 16.Bd2 Bxd2 17.Nxd2 Qxd2 18.Rac1 Nd4 19.Qe4 c6 20.Rb1  
Stockfish's line: 16.Rf1 e4 17.Qxd5 Rxd5 18.Ne1 Rhd8 19.Nc2 Kc8

## Game 18: Petrov's Defense (White 1375, Black 1261)

**6.Qe2** · Mistake · 59% → 49%

> 6.Be2 was better: it develops another piece.

After the move: 6.Qe2 d5 7.Bf4 Nc6 8.Nc3 Nxc3 9.bxc3 Bf5 10.Bxc7  
Stockfish's line: 6.Be2 Qd8 7.O-O Be7 8.Bd3 Nf6 9.c4 O-O

**6…Nf6** · Inaccuracy · 51% → 46%

> A small slip. Stockfish prefers 6…d5 (then 7.Bf4 Nc6 8.Nc3 Nxc3 9.bxc3).

After the move: 6…Nf6 7.Be3 d5 8.Nc3 Nc6 9.h3 Be6 10.O-O-O O-O-O  
Stockfish's line: 6…d5 7.Bf4 Nc6 8.Nc3 Nxc3 9.bxc3 Bf5 10.Bxc7

**12.Bf4** · Blunder · 47% → 11%

> 12…Nxf2 forks your rook and your rook: after 13.Bc4 Bd8 14.Rhe1 Nxd1 15.Kxd1, you've given your rook and a pawn for a knight. Stockfish prefers 12.h3 (then 12…Nxe3 13.fxe3 Nb4 14.c3 Nd5).

After the move: 12.Bf4 Nxf2 13.Bc4 Bd8 14.Rhe1 Nxd1 15.Kxd1 Ne7 16.Bg3  
Stockfish's line: 12.h3 Nxe3 13.fxe3 Nb4 14.c3 Nd5 15.Re1 Bd7

**22.Nbd2** · Inaccuracy · 15% → 8%

> After 22…Nxd4, you lose a pawn. 22.Nc3 was better: it keeps the d-file next to your king closed.

After the move: 22.Nbd2 Nxd4 23.Be3 Bc6 24.Nc3 Ne6 25.Nde4 Bd8 26.Rd2  
Stockfish's line: 22.Nc3 Na7 23.Na5 c6 24.Bf3 Bg5 25.Bxg5 hxg5

**37.b4** · Blunder · 1% → 0%

> This allows mate in 4, starting with 37…Rfd8. 37.b3 was much better: it avoids the mate.

After the move: 37.b4 Rfd8 38.bxc5 Rd1 39.c6 Rbd8 40.cxb7 R8d2#  
Stockfish's line: 37.b3 axb3+ 38.Kxb3 Rbd8 39.a4 Rd2 40.h4 Rfd8

**44.a4** · Blunder · 1% → 0%

> This allows mate in 7, starting with 44…Rfc8. 44.Kc6 was much better: it avoids the mate.

After the move: 44.a4 Rfc8 45.Ka6 Ra8+ 46.Kb5 Ra5+ 47.Kxb6 Rxa4 48.g4  
Stockfish's line: 44.Kc6 Ra8 45.a4 Rxa4 46.h4 Rc8+ 47.Kd6 b5

## Game 19: Ruy Lopez: Berlin Defense (White 1437, Black 1526)

**9…Be6** · Mistake · 46% → 36%

> Stockfish prefers 9…Bxf3 (then 10.Qxf3 Bh6 11.a4 Na5 12.Bc2).

After the move: 9…Be6 10.Bxe6 fxe6 11.a4 Bg7 12.Ng5 Ke7 13.Rd1 Qd7  
Stockfish's line: 9…Bxf3 10.Qxf3 Bh6 11.a4 Na5 12.Bc2 b4 13.d4

**10.Bc2** · Mistake · 64% → 53%

> Stockfish prefers 10.Bxe6 (then 10…fxe6 11.a4 Bg7 12.Ng5 Ke7).

After the move: 10.Bc2 Bg7 11.a4 Bd7 12.d4 O-O 13.dxe5 Nxe5 14.Nxe5  
Stockfish's line: 10.Bxe6 fxe6 11.a4 Bg7 12.Ng5 Ke7 13.Rd1 Qd7

**15…Bf6** · Inaccuracy · 56% → 50%

> A small slip. Stockfish prefers 15…a5 (then 16.a4 Nd4 17.cxd4 exd4 18.Nxf7).

After the move: 15…Bf6 16.Ngf3 Na5 17.Bc2 c5 18.Rfe1 Bg7 19.a4 Be6  
Stockfish's line: 15…a5 16.a4 Nd4 17.cxd4 exd4 18.Nxf7 dxe3 19.fxe3

**18…Bc6** · Inaccuracy · 49% → 42%

> A small slip. Stockfish prefers 18…Bg7 (then 19.Nf1 Nc6 20.Qd2 Be6 21.Ng3).

After the move: 18…Bc6 19.b4 Nb7 20.d4 cxb4 21.cxb4 Rfc8 22.a4 bxa4  
Stockfish's line: 18…Bg7 19.Nf1 Nc6 20.Qd2 Be6 21.Ng3 Nxg3 22.fxg3

**20.Bb3** · Inaccuracy · 57% → 52%

> A small slip. Stockfish prefers 20.d4 (then 20…Bg7 21.Qd2 a5 22.a4 b4).

After the move: 20.Bb3 Bg7 21.Qd2 Rfe8 22.Bh6 Bxh6 23.Qxh6 Qf8 24.Qd2  
Stockfish's line: 20.d4 Bg7 21.Qd2 a5 22.a4 b4 23.d5 Bd7

**21…Nf6** · Inaccuracy · 51% → 44%

> A small slip. Stockfish prefers 21…Qd7 (then 22.Ne3 h6 23.g4 c4 24.dxc4).

After the move: 21…Nf6 22.Ne3 Qd7 23.Bxf6 Bxf6 24.Bd5 Nd8 25.Bxc6 Nxc6  
Stockfish's line: 21…Qd7 22.Ne3 h6 23.g4 c4 24.dxc4 Nc5 25.gxh5

**22…a5** · Inaccuracy · 44% → 37%

> A small slip. Stockfish prefers 22…Qd7 (then 23.Bxf6 Bxf6 24.Bd5 Nd8 25.Bxc6).

After the move: 22…a5 23.a4 b4 24.d4 Qc7 25.Bxf6 Bxf6 26.dxe5 dxe5  
Stockfish's line: 22…Qd7 23.Bxf6 Bxf6 24.Bd5 Nd8 25.Bxc6 Nxc6 26.Nd5

**23.Ng4** · Inaccuracy · 63% → 55%

> A small slip. Stockfish prefers 23.a4 (then 23…b4 24.d4 Qc7 25.Bxf6 Bxf6).

After the move: 23.Ng4 h5 24.Ne3 Qd7 25.Bxf6 Bxf6 26.Bd5 Nd8 27.d4  
Stockfish's line: 23.a4 b4 24.d4 Qc7 25.Bxf6 Bxf6 26.dxe5 dxe5

**24.Bc2** · Inaccuracy · 57% → 49%

> A small slip. Stockfish prefers 24.Bd5 (then 24…Bxd5 25.exd5 h5 26.Nxf6+ Bxf6).

After the move: 24.Bc2 Nd8 25.d4 Ne6 26.dxe5 Nxg5 27.Nxf6+ Bxf6 28.exf6  
Stockfish's line: 24.Bd5 Bxd5 25.exd5 h5 26.Nxf6+ Bxf6 27.Qd2 Rfe8

**28…g5** · Inaccuracy · 49% → 40%

> A small slip. Stockfish prefers 28…f5 (then 29.Bg5 Qf7 30.b3 Nd8 31.Rab1).

After the move: 28…g5 29.b3 d5 30.exd5 Bxd5 31.bxa4 bxa4 32.d4 e4  
Stockfish's line: 28…f5 29.Bg5 Qf7 30.b3 Nd8 31.Rab1 Ne6 32.Bd2

**29…axb3** · Mistake · 39% → 23%

> Taking on b3 looked free, but the bishop on c2 defends it: after 30.Bxb3+ Rf7 31.Nd2 Na5 32.Bxf7+ Qxf7, you've given your rook for a bishop. Stockfish prefers 29…d5 (then 30.exd5 Bxd5 31.c4 bxc4 32.dxc4).

After the move: 29…axb3 30.Bxb3+ Rf7 31.Nd2 Na5 32.Bxf7+ Qxf7 33.c4 bxc4  
Stockfish's line: 29…d5 30.exd5 Bxd5 31.c4 bxc4 32.dxc4 Bc6 33.Bg6

**30…Kh8** · Mistake · 24% → 11%

> After 31.Nxg5, you lose a pawn. 30…Rf7 was better: the rook covers g7, so that doesn't work.

After the move: 30…Kh8 31.Nxg5 Be8 32.Ne6 c4 33.Nxg7 Qxg7 34.dxc4 bxc4  
Stockfish's line: 30…Rf7 31.Nd2 Na5 32.Bxf7+ Qxf7 33.c4 bxc4 34.dxc4

**31.d4** · Blunder · 89% → 59%

> You missed 31.Nxg5: it wins a pawn.

After the move: 31.d4 Qe8 32.Bc2 Bd7 33.dxc5 Nxc5 34.Red1 Be6 35.Rxd6  
Stockfish's line: 31.Nxg5 Be8 32.Ne6 c4 33.Nxg7 Qxg7 34.dxc4 bxc4

**32…exd4** · Mistake · 34% → 20%

> You missed 32…Qe8: it wins a pawn (33.Reb1 Ra3 34.Bc1 Rxc3).

After the move: 32…exd4 33.Nxd4 Be8 34.Red1 Qf7 35.Rdb1 Ra5 36.Qd1 Qd7  
Stockfish's line: 32…Qe8 33.Reb1 Ra3 34.Bc1 Rxc3 35.d5 Bd7 36.a4

**33.cxd4** · Blunder · 80% → 54%

> 33.Nxd4 was much better: it puts your knight on d4, an outpost no pawn can chase it from and doesn't give your opponent a passed pawn on c4.

After the move: 33.cxd4 Bxe4 34.Bxg5 fxg5 35.Bxe4 g4 36.hxg4 hxg4 37.Nh2  
Stockfish's line: 33.Nxd4 Be8 34.Red1 Qf7 35.Rdb1 Ra5 36.Qd1 Qd7

**35…Qg6** · Mistake · 49% → 32%

> White was already threatening 36.Qxb5. 35…Qg6 doesn't deal with it: after 36.Qxb5, you lose a pawn. 35…Qd5 was better: the queen covers b5, so that doesn't work.

After the move: 35…Qg6 36.Qxb5 Qf7 37.Rab1 Nd8 38.d5 c3 39.Qc4 Ra5  
Stockfish's line: 35…Qd5 36.Rab1 Rf7 37.Qxb5 Qxb5 38.Rxb5 Rxa2 39.Rc1

**36…Na5** · Mistake · 31% → 14%

> After 37.Bd2 Rg8 38.Qd5 c3 39.Bxc3, you lose a pawn. Stockfish prefers 36…Qf7 (then 37.Rab1 Nd8 38.d5 c3 39.Qc4).

After the move: 36…Na5 37.Bd2 Rg8 38.Qd5 c3 39.Bxc3 g4 40.hxg4 hxg4  
Stockfish's line: 36…Qf7 37.Rab1 Nd8 38.d5 c3 39.Qc4 Ra5 40.Qxc3

**38.Qd7** · Mistake · 88% → 69%

> You missed 38.Qd5: it wins the knight (38…Nb3 39.axb3 Rxa1 40.Rxa1 cxb3 41.Qxd6).

After the move: 38.Qd7 Bf8 39.Bc3 Kg8 40.Qe6+ Qf7 41.d5 Nb7 42.Qf5  
Stockfish's line: 38.Qd5 Nb3 39.axb3 Rxa1 40.Rxa1 cxb3 41.Qxd6 Qe8

**38…Rd8** · Inaccuracy · 31% → 23%

> After 39.Qe6 Ra7 40.Rac1 Nc6 41.Rxc4, you lose a pawn. 38…Bf8 was better: it puts your rook on the open b-file.

After the move: 38…Rd8 39.Qe6 Ra7 40.Rac1 Nc6 41.Rxc4 Re7 42.Qd5 Rxe1+  
Stockfish's line: 38…Bf8 39.Bc3 Kg8 40.Qe6+ Qf7 41.d5 Nb7 42.Qf5

**39.Qc7** · Blunder · 77% → 54%

> After 39…Rdc8 40.Qxd6 c3 41.Bxg5 Rc6 42.Qd5 fxg5, you've given your bishop for two pawns. 39.Qe6 was much better: the queen covers c8, so that doesn't work.

After the move: 39.Qc7 Rdc8 40.Qxd6 c3 41.Bxg5 Rc6 42.Qd5 fxg5 43.Ne5  
Stockfish's line: 39.Qe6 Ra7 40.Rac1 Nc6 41.Rxc4 Re7 42.Qd5 Rxe1+

**39…g4** · Blunder · 46% → 10%

> After 40.Nh4 Qd3 41.Bxa5, you lose your knight. 39…Rdc8 was much better: it wins White's bishop for two pawns (40.Qxd6 c3 41.Bxg5 Rc6 42.Qd5 fxg5).

After the move: 39…g4 40.Nh4 Qd3 41.Bxa5 g3 42.fxg3 Qxg3 43.Nf5 Qg5  
Stockfish's line: 39…Rdc8 40.Qxd6 c3 41.Bxg5 Rc6 42.Qd5 fxg5 43.Ne5

**40.hxg4** · Mistake · 90% → 71%

> You missed 40.Nh4: it wins the knight (40…Qd3 41.Bxa5).

After the move: 40.hxg4 Rdc8 41.Qxd6 hxg4 42.Nh4 Qh5 43.g3 c3 44.Bf4  
Stockfish's line: 40.Nh4 Qd3 41.Bxa5 g3 42.fxg3 Qxg3 43.Nf5 Qg5

**43…Rc6** · Mistake · 30% → 15%

> 43…c3 was better: it kicks the bishop off d2 first (44.Bf4 Nc4 45.Qe6).

After the move: 43…Rc6 44.Qb4 Bf8 45.Qb2 Qd5 46.Bc3 Rc7 47.Qc2 Nc6  
Stockfish's line: 43…c3 44.Bf4 Nc4 45.Qe6 Nd2 46.Kg2 Re8 47.Qc6

**45.Re8+** · Blunder · 90% → 8%

> This puts your rook on e8 where it can be taken: after 45…Qxe8 46.Qxe8+ Rxe8, you lose your rook. 45.Bf4 was much better: it puts your bishop on f4, an outpost no pawn can chase it from and puts your rook on the open e-file.

After the move: 45.Re8+ Qxe8 46.Qxe8+ Rxe8 47.Bf4 c2 48.Kg2 Kg8 49.Nf5  
Stockfish's line: 45.Bf4 Bf8 46.Kg2 Rca6 47.Rh1 Kg8 48.Nf5 R6a7

## Game 20: Bishop's Opening: Ponziani Gambit (White 1100, Black 1569)

**3…d5** · Inaccuracy · 51% → 42%

> You missed 3…exd4: it wins a pawn.

After the move: 3…d5 4.dxe5 dxc4 5.Qxd8+ Kxd8 6.exf6 gxf6 7.Ne2 Be6  
Stockfish's line: 3…exd4 4.Nf3 Bc5 5.O-O O-O 6.e5 d5 7.Bb3

**8…Bb4** · Blunder · 39% → 13%

> 8…Be6 was much better: it develops another piece.

After the move: 8…Bb4 9.O-O-O+ Nd7 10.Nd5 Bd6 11.Bxd6 cxd6 12.Ne2 Nb6  
Stockfish's line: 8…Be6 9.Nge2 Kc8 10.Rd1 Rd8 11.Rxd8+ Kxd8 12.Ng3

**9.Ne2** · Mistake · 87% → 71%

> 9.O-O-O+ was better: it gets your king castled and puts your rook on the open d-file.

After the move: 9.Ne2 c6 10.O-O-O+ Ke8 11.Ng3 Rg8 12.Bd6 a5 13.a3  
Stockfish's line: 9.O-O-O+ Nd7 10.Nd5 Bd6 11.Bxd6 cxd6 12.Ne2 Nb6

**10.Rd1+** · Inaccuracy · 75% → 66%

> 10.O-O-O+ was better: it gets your king castled.

After the move: 10.Rd1+ Nd7 11.f3 Be6 12.a3 Ba5 13.Kf2 c6 14.Nd4  
Stockfish's line: 10.O-O-O+ Nd7 11.f3 Be6 12.Nd5 Bxd5 13.Rxd5 c6

**11…Bh5** · Blunder · 32% → 10%

> Stockfish prefers 11…Be6 (then 12.a3 Ba5 13.Kf2 h5 14.Nd5).

After the move: 11…Bh5 12.h4 h6 13.a3 Be7 14.Nd5 c6 15.Ne3 Ke8  
Stockfish's line: 11…Be6 12.a3 Ba5 13.Kf2 h5 14.Nd5 Kc8 15.h4

**13.Bg3** · Mistake · 87% → 67%

> 13.a3 was better: it kicks the bishop off b4 first (13…Be7 14.Bh6 Bf8).

After the move: 13.Bg3 h5 14.Bh4 Ke7 15.h3 c6 16.a3 hxg4 17.hxg4  
Stockfish's line: 13.a3 Be7 14.Bh6 Bf8 15.Bxf8 Rxf8 16.f4 h5

**13…f5** · Blunder · 33% → 7%

> This puts your pawn on f5 where it can be taken: after 14.exf5 Bxf5 15.gxf5, you lose your bishop. Stockfish prefers 13…h5 (then 14.Bh4 Ke7 15.h3 c6 16.a3).

After the move: 13…f5 14.exf5 Bxf5 15.gxf5 Kc8 16.a3 Be7 17.Nd5 Bd8  
Stockfish's line: 13…h5 14.Bh4 Ke7 15.h3 c6 16.a3 hxg4 17.hxg4

**22.Re4** · Inaccuracy · 92% → 83%

> Black was already threatening 22…Nf3+, which forks your king and your bishop. 22.Re4 doesn't deal with it: after 22…Nf3+ 23.Kf2 Rxe4 24.Kxf3, you've given your rook for a knight. 22.O-O was better: it wins a pawn (22…a5 23.Bg3 a4 24.bxc4).

After the move: 22.Re4 Nf3+ 23.Kf2 Rxe4 24.Kxf3 Re6 25.Nf4 Ra6 26.bxc4  
Stockfish's line: 22.O-O a5 23.Bg3 a4 24.bxc4 b4 25.Bxe5 Rxe5

**24…Re5** · Inaccuracy · 18% → 10%

> A small slip in a hard position. Stockfish prefers 24…Re6 (then 25.Nf4 Ra6 26.bxc4 b4 27.Ra1).

After the move: 24…Re5 25.Bf6 Re6 26.g5 Ra6 27.Nf4 Rxa2 28.bxc4 a5  
Stockfish's line: 24…Re6 25.Nf4 Ra6 26.bxc4 b4 27.Ra1 Kb7 28.Be7

**25.Rd1** · Inaccuracy · 90% → 81%

> 25.Bf6 was better: it chases the rook off e5 first (25…Re6 26.g5 Ra6).

After the move: 25.Rd1 Kb7 26.Bd8 b4 27.h4 Ra5 28.Nc1 Rc5 29.Be7  
Stockfish's line: 25.Bf6 Re6 26.g5 Ra6 27.Nf4 Rxa2 28.bxc4 a5

**26.Bg3** · Blunder · 83% → 58%

> Stockfish prefers 26.Bd8 (then 26…b4 27.h4 Ra5 28.Nc1 Rc5).

After the move: 26.Bg3 Rf8+ 27.Nf4 cxb3 28.cxb3 g5 29.h4 gxf4 30.Bxf4  
Stockfish's line: 26.Bd8 b4 27.h4 Ra5 28.Nc1 Rc5 29.Be7 Rc6

**27.Kg2** · Blunder · 57% → 9%

> After 27…Rxe2+, you lose your knight. 27.Nf4 was much better: it moves your knight out of danger first.

After the move: 27.Kg2 Rxe2+ 28.Kg1 Rxc2 29.bxc4 Rxc4 30.g5 a6 31.h4  
Stockfish's line: 27.Nf4 g5 28.h4 gxf4 29.Bxf4 cxb3 30.cxb3 c5
