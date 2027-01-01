import { BoardArrows } from '@/components/board-arrows';
import Chessboard, { type ChessboardRef } from '@/components/chess-board';
import { Prompt, ResultSheet, RunEnd, Stage, StageBody, useStageBoard } from '@/components/stage';
import { Raised } from '@/components/ui/raised';
import { play } from '@/lib/sound';
import { useScene } from '@/components/scenario';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { markDone } from '@/lib/activity';
import { useLevel } from '@/lib/level';
import { getReview, listGames } from '@/lib/my-games';
import { getChecks, recordCheck } from '@/lib/store';
import { playLine } from '@lib/analysis';
import { checkRound, checksFrom, safeFirst, type Check } from '@lib/blunder-check';
import { formatLine } from '@lib/explain';
import { sanWords, type Level } from '@lib/levels';
import type { Scenario } from '@lib/scenarios';
import { CHECKED } from '@lib/today';
import * as Haptics from 'expo-haptics';
import * as React from 'react';
import { View } from 'react-native';

// Blunder check: two moves in a position from a real game, one of them a blunder. You say which one is
// safe, and the board shows what the other runs into. Your own reviewed games come first.

/** Games to look through: enough for a few rounds, quick to read. */
const GAMES = 15;
const COLORS = { A: '#5b8cff', B: '#ff8a3d' } as const;
type Choice = keyof typeof COLORS;
type Asked = Check & { opponent?: string };

function newRound(level: Level): Asked[] {
  const opponents = new Map<string, string>();
  const mine: Check[] = [];
  const theirs: Check[] = [];
  for (const g of listGames().filter((x) => x.reviewed && x.side).slice(0, GAMES)) {
    const review = getReview(g.id);
    if (!review) continue;
    const other = g.side === 'w' ? 'b' : 'w';
    const [own, foe] = [checksFrom(review, g.id, g.side), checksFrom(review, g.id, other)];
    for (const c of [...own, ...foe]) opponents.set(c.id, g.side === 'w' ? g.black : g.white);
    mine.push(...own);
    theirs.push(...foe);
  }
  return checkRound([...mine, ...theirs], getChecks(), level, Date.now()).map((c) => ({ ...c, opponent: opponents.get(c.id) }));
}

export default function BlunderCheckScreen() {
  const level = useLevel();
  const [round, setRound] = React.useState(() => newRound(level));
  const [at, setAt] = React.useState(0);
  const [again, setAgain] = React.useState(false); // ten more
  const [picked, setPicked] = React.useState<Choice>();
  const [right, setRight] = React.useState(0);
  const check = round[at];

  if (!check) {
    const missed = round.length - right;
    return (
      <RunEnd
        right={right}
        total={round.length}
        title={missed ? `${right} of ${round.length} safe` : 'You kept everything'}
        body={`${missed ? `${missed === 1 ? 'The one' : `The ${missed}`} you missed ${missed === 1 ? 'comes' : 'come'} back another day. ` : ''}In your next game, ask it before every move: what can they take or check after this?`}
        again="Ten more"
        onAgain={() => {
          setAgain(true);
          setRound(newRound(level));
          setAt(0);
          setRight(0);
        }}
      />
    );
  }

  const safe: Choice = safeFirst(check) ? 'A' : 'B';
  function pick(c: Choice) {
    setPicked(c);
    const ok = c === safe;
    if (ok) setRight((n) => n + 1);
    recordCheck(check.id, ok);
    if (at === round.length - 1) markDone(CHECKED);
    play(ok ? 'right' : 'wrong');
    Haptics.notificationAsync(ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error).catch(() => undefined);
  }

  return (
    <Stage follows={again} done={at + (picked ? 1 : 0)} total={round.length} count={`${at + 1}/${round.length}`}>
      <Position
        key={`${check.id}:${at}`}
        check={check}
        safe={safe}
        picked={picked}
        beginner={level === 'beginner'}
        onPick={pick}
        next={at === round.length - 1 ? 'Finish' : 'Next'}
        onNext={() => {
          setPicked(undefined);
          setAt((n) => n + 1);
        }}
      />
    </Stage>
  );
}

type PositionProps = { check: Asked; safe: Choice; picked?: Choice; beginner: boolean; onPick: (c: Choice) => void; next: string; onNext: () => void };

function Position({ check, safe, picked, beginner, onPick, next, onNext }: PositionProps) {
  const size = useStageBoard(148);
  const board = React.useRef<ChessboardRef>(null);
  const base = React.useMemo(() => ({ fen: check.fen }), [check.fen]);
  const [scene, setScene] = useScene(board, base);
  const { moves, blunder } = React.useMemo(() => {
    const [good] = playLine(check.fen, [check.safe], 1);
    const bad = playLine(check.fen, [check.bad, ...check.line], 1 + check.line.length);
    const s: Scenario = { kind: 'played', title: '', start: check.fen, fromPly: 1, moves: bad, text: formatLine(bad), outcome: '' };
    return { moves: safe === 'A' ? { A: good, B: bad[0] } : { A: bad[0], B: good }, blunder: s };
  }, [check, safe]);
  const side = check.fen.split(' ')[1] === 'w' ? 'w' : 'b';
  const name = (m: (typeof moves)['A']) => (beginner ? sanWords(m.san).replace(/^./, (c) => c.toUpperCase()) : formatLine([m]));
  const show = () => setScene({ s: blunder, step: 0, playing: true });

  return (
    <StageBody
      prompt={<Prompt side={side} eyebrow={check.opponent ? `Your game vs ${check.opponent}` : 'A game on Lichess'} title="Which move is safe?" />}
      board={
        <View style={{ width: size, height: size }}>
          <Chessboard ref={board} boardSize={size} fen={check.fen} flipped={side === 'b'} gestureEnabled={false} />
          {!scene && <BoardArrows size={size} flipped={side === 'b'} arrows={(['A', 'B'] as const).map((c) => ({ from: moves[c].from, to: moves[c].to, color: COLORS[c] }))} />}
        </View>
      }
      actions={
        <View className="gap-3">
          {(['A', 'B'] as const).map((c) => (
            <Raised
              key={c}
              onPress={() => {
                onPick(c);
                show();
              }}
              accessibilityLabel={`${c}: ${sanWords(moves[c].san)}`}
              className="flex-row items-center gap-3 rounded-2xl bg-card px-3.5 py-3">
              <View style={{ backgroundColor: COLORS[c] }} className="size-8 items-center justify-center rounded-full">
                <Text className="font-black text-[#0b1020]">{c}</Text>
              </View>
              <Text className="flex-1 text-[17px] font-extrabold">{name(moves[c])}</Text>
            </Raised>
          ))}
        </View>
      }
      sheet={
        picked && (
          <ResultSheet
            grade={picked === safe ? 'solved' : 'wrong'}
            title={picked === safe ? 'Right, that one’s safe' : `No, ${name(moves[picked]).replace(/^./, (x) => (beginner ? x.toLowerCase() : x))} loses`}
            note={beginner ? check.plain : check.why}
            next={next}
            onNext={onNext}
            extra={
              <Button variant="secondary" onPress={show}>
                <Text>Show again</Text>
              </Button>
            }
          />
        )
      }
    />
  );
}
