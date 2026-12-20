import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { PlanList } from '@/components/plan-list';
import { OUTCOME, PuzzleBoard } from '@/components/puzzle-board';
import { useLevel } from '@/lib/level';
import { getLessonSource } from '@/lib/lesson-source';
import { getDeck, getGames, setDeck, setGames, useGames } from '@/lib/store';
import { forSide } from '@lib/analysis';
import { conceptFor, getConcept } from '@lib/concepts';
import { endgameFor } from '@lib/endgames';
import { buildLesson, THEMES, type Chapter, type Lesson, type TurningPoint } from '@lib/lesson';
import { beginnerHabit, beginnerPoints, sanWords, standing, symbolWords } from '@lib/levels';
import { findPattern, summarize, upsertSummary } from '@lib/pattern';
import { fromTurningPoint, type Puzzle } from '@lib/practice';
import { addCards, newCard, type Grade } from '@lib/srs';
import type { PositionEval, Side } from '@lib/types';
import { router, Stack } from 'expo-router';
import * as React from 'react';
import { Platform, ScrollView, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';

// A finished review, taught as a lesson: the story of the game, the moments that decided it as
// "find the move" puzzles on the board, then one takeaway. One step per screen. For players who are
// just starting, the same facts in plain words: at most two turning points (lost pieces, missed wins
// and mates), moves spelled out, no chess-book symbols or engine lines, and a habit as the takeaway.
type Outcome = Grade;

const PHASE: Record<Chapter['phase'], string> = { opening: 'Opening', middlegame: 'Middlegame', endgame: 'Endgame' };
// Book-style annotations read in a serif, like a chess book.
const SERIF = { fontFamily: Platform.select({ ios: 'Georgia', default: 'serif' }) };

export default function LessonScreen() {
  const source = getLessonSource();
  const { width } = useWindowDimensions();
  const boardSize = Math.floor((width - 32) / 8) * 8;
  // Your side when the game came from your username; otherwise the side that lost, which has the lesson.
  const [side, setSide] = React.useState<Side>(source?.side ?? (source?.game.result === '1-0' ? 'b' : 'w'));
  const [step, setStep] = React.useState(0);
  const [outcomes, setOutcomes] = React.useState<Record<number, Outcome>>({});
  const scroll = React.useRef<ScrollView>(null);
  const beginner = useLevel() === 'beginner';

  const lesson = React.useMemo(() => {
    if (!source) return null;
    const l = buildLesson(source.review, side, source.game.result);
    // "Your pattern" reads the slips, which stay whole; only the moments to replay are fewer.
    return beginner ? { ...l, turningPoints: beginnerPoints(l.turningPoints) } : l;
  }, [source, side, beginner]);

  const puzzles = React.useMemo(() => {
    if (!source || !lesson) return {};
    const { game, review } = source;
    return Object.fromEntries(
      lesson.turningPoints.map((tp) => [tp.ply, fromTurningPoint(`${game.id}:${side}:${tp.ply}`, tp, review.evals[tp.ply - 1], review.moves[tp.ply - 2]?.uci)])
    ) as Record<number, Puzzle | null>;
  }, [source, lesson, side]);

  // Every lesson counts toward "your pattern" (one entry per game, from the side last chosen).
  React.useEffect(() => {
    if (source && lesson) setGames(upsertSummary(getGames(), summarize(source.game.id, source.game.endTime, lesson, source.review)));
  }, [source, lesson]);

  React.useEffect(() => scroll.current?.scrollTo({ y: 0, animated: false }), [step]);

  if (!source || !lesson) {
    return (
      <View className="flex-1 items-center justify-center gap-4 p-6">
        <Stack.Screen options={{ title: 'Lesson' }} />
        <Text className="text-center text-muted-foreground">Review a game first, then turn it into a lesson.</Text>
        <Button onPress={() => router.back()}>
          <Text>Back</Text>
        </Button>
      </View>
    );
  }

  const { game, review } = source;
  const tps = lesson.turningPoints;
  const total = tps.length + 2;
  const tp = step >= 1 && step <= tps.length ? tps[step - 1] : undefined;

  function finish(tp: TurningPoint, o: Outcome) {
    setOutcomes((r) => ({ ...r, [tp.ply]: o }));
    // The moments you got wrong come back for review, on a schedule set by how this went.
    const puzzle = puzzles[tp.ply];
    if (tp.kind !== 'mistake' || !puzzle) return;
    const card = newCard(
      { id: puzzle.id, puzzle, label: `${tp.label}${tp.mark}`, game: `${game.white} vs ${game.black}`, note: tp.note, theme: tp.theme },
      o,
      Date.now()
    );
    setDeck(addCards(getDeck(), [card]));
  }

  function pickSide(s: Side) {
    setSide(s);
    setStep(0);
    setOutcomes({});
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Lesson' }} />
      <ScrollView ref={scroll} contentContainerClassName="gap-4 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <View className="gap-2">
          <Text className="text-xs text-muted-foreground">
            Step {step + 1} of {total}
          </Text>
          <Progress value={((step + 1) / total) * 100} />
        </View>

        {step === 0 && (
          <Story lesson={lesson} evals={review.evals} side={side} names={[game.white, game.black]} onSide={pickSide} beginner={beginner} />
        )}

        {tp && puzzles[tp.ply] && (
          <TurningPointStep
            key={`${side}-${tp.ply}`}
            tp={tp}
            puzzle={puzzles[tp.ply]!}
            side={side}
            boardSize={boardSize}
            outcome={outcomes[tp.ply]}
            onDone={(o) => finish(tp, o)}
            beginner={beginner}
          />
        )}

        {step === total - 1 && <Takeaway lesson={lesson} outcomes={outcomes} beginner={beginner} />}

        <View className="flex-row gap-2">
          {step > 0 && (
            <Button variant="outline" className="flex-1" onPress={() => setStep((s) => s - 1)}>
              <Text>Back</Text>
            </Button>
          )}
          {step < total - 1 ? (
            <Button className="flex-1" onPress={() => setStep((s) => s + 1)}>
              <Text>{step === 0 ? (tps.length ? 'Start the lesson' : 'See the takeaway') : tp && !outcomes[tp.ply] ? 'Skip' : 'Next'}</Text>
            </Button>
          ) : (
            <Button className="flex-1" onPress={() => router.back()}>
              <Text>Done</Text>
            </Button>
          )}
        </View>
      </ScrollView>
    </>
  );
}

function Story({
  lesson,
  evals,
  side,
  names,
  onSide,
  beginner,
}: {
  lesson: Lesson;
  evals: PositionEval[];
  side: Side;
  names: [string, string];
  onSide: (s: Side) => void;
  beginner: boolean;
}) {
  return (
    <View className="gap-4">
      <View className="flex-row gap-2">
        {(['w', 'b'] as const).map((s, i) => (
          <Button key={s} size="sm" variant={side === s ? 'secondary' : 'ghost'} className="flex-1" onPress={() => onSide(s)}>
            <Text numberOfLines={1}>I was {names[i]}</Text>
          </Button>
        ))}
      </View>
      <View className="gap-1">
        <Text className="text-2xl font-semibold tracking-tight">{lesson.title}</Text>
        <Text className="text-sm text-muted-foreground">{lesson.subtitle}</Text>
      </View>
      <EvalGraph evals={evals} side={side} marks={lesson.turningPoints.filter((t) => t.kind === 'mistake').map((t) => t.ply)} beginner={beginner} />
      {lesson.trap && <TrapNote trap={lesson.trap} />}
      {lesson.chapters.map((c, i) => (
        <Card key={i} className="gap-2 py-4">
          <CardContent className="gap-2 px-4">
            <View className="flex-row items-center justify-between">
              <Text className="font-semibold">
                {PHASE[c.phase]} <Text className="text-sm font-normal text-muted-foreground">· moves {c.fromMove}–{c.toMove}</Text>
              </Text>
              <Badge className="bg-secondary">
                <Text className="text-foreground">{beginner ? symbolWords(c.symbol, side) : c.symbol}</Text>
              </Badge>
            </View>
            <Text style={SERIF} className="text-base leading-6">{c.text}</Text>
          </CardContent>
        </Card>
      ))}
      {!beginner && <Plans plans={lesson.plans} />}
    </View>
  );
}

/** The plans behind the game: the opening's for your side, and the pawn structure's once the middlegame set in. */
function Plans({ plans }: { plans: Lesson['plans'] }) {
  const { opening, structure } = plans;
  if (!opening && !structure) return null;
  return (
    <Card className="gap-4 py-4">
      <CardContent className="gap-4 px-4">
        <Text className="font-semibold">The plans in this game</Text>
        {opening && (
          <View className="gap-2">
            <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">{opening.name}</Text>
            <Text style={SERIF} className="text-base leading-6">{opening.idea}</Text>
            <PlanList title="Your plans" items={opening.plan} />
            <Button variant="link" className="items-start px-0" onPress={() => router.push(`/openings/${opening.id}`)}>
              <Text>More on this opening</Text>
            </Button>
          </View>
        )}
        {structure && (
          <View className={`gap-2 ${opening ? 'border-t border-border pt-4' : ''}`}>
            <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">{structure.name}</Text>
            <Text style={SERIF} className="text-base leading-6">
              {structure.yours === null
                ? 'Both sides play with this structure.'
                : structure.yours
                  ? 'It was your structure.'
                  : "It was your opponent's structure."}
            </Text>
            <PlanList title={structure.yours === false ? 'Your plans against it' : 'Your plans'} items={structure.plan} />
            <Button variant="link" className="items-start px-0" onPress={() => router.push(`/structures/${structure.id}`)}>
              <Text>More on this structure</Text>
            </Button>
          </View>
        )}
      </CardContent>
    </Card>
  );
}

/** A known opening trap in the game: you fell for it, or your opponent did. */
function TrapNote({ trap }: { trap: NonNullable<Lesson['trap']> }) {
  return (
    <Card className="gap-2 py-4">
      <CardContent className="gap-2 px-4">
        <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">Opening trap</Text>
        <Text style={SERIF} className="text-base leading-6">{trap.text}</Text>
        <Button variant="link" className="items-start px-0" onPress={() => router.push(`/traps/${trap.id}`)}>
          <Text>Learn the {trap.name} →</Text>
        </Button>
      </CardContent>
    </Card>
  );
}

/** Your winning chances across the game, with the turning points marked. */
function EvalGraph({ evals, side, marks, beginner }: { evals: PositionEval[]; side: Side; marks: number[]; beginner: boolean }) {
  const [w, setW] = React.useState(0);
  const h = 64;
  const x = (i: number) => (evals.length > 1 ? (i / (evals.length - 1)) * w : 0);
  const y = (i: number) => h - (forSide(evals[i], side) / 100) * h;
  return (
    <View className="gap-1" onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && (
        <Svg width={w} height={h}>
          <Line x1={0} y1={h / 2} x2={w} y2={h / 2} stroke="#3a4562" strokeWidth={0.5} />
          <Polyline points={evals.map((_, i) => `${x(i)},${y(i)}`).join(' ')} fill="none" stroke="#2ed17a" strokeWidth={2.5} />
          {marks.map((p) => (
            <Circle key={p} cx={x(p)} cy={y(p)} r={4} fill="#ff4d57" />
          ))}
        </Svg>
      )}
      <Text className="text-xs text-muted-foreground">
        {beginner ? 'How the game swung: up is good for you. Red dots: where it went wrong.' : 'Your winning chances, move by move. Red dots: the turning points.'}
      </Text>
    </View>
  );
}

function TurningPointStep({
  tp,
  puzzle,
  side,
  boardSize,
  outcome,
  onDone,
  beginner,
}: {
  tp: TurningPoint;
  puzzle: Puzzle;
  side: Side;
  boardSize: number;
  outcome?: Outcome;
  onDone: (o: Outcome) => void;
  beginner: boolean;
}) {
  const moveNo = Math.ceil(tp.ply / 2);
  const answer = tp.answer!;
  const concept = tp.theme && tp.kind === 'mistake' ? conceptFor(tp.theme) : undefined;
  const endgame = tp.kind === 'mistake' && tp.phase === 'endgame' ? endgameFor(tp.fen, side) : undefined;
  return (
    <View className="gap-4">
      <View className="gap-1">
        <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">
          {tp.kind === 'mistake' ? `Turning point · move ${moveNo}` : `Your best moment · move ${moveNo}`}
        </Text>
        <Text className="text-2xl font-semibold tracking-tight">
          {tp.kind === 'mistake' ? (beginner ? 'Find a better move' : 'Find the move a pro plays') : 'Find the move you played'}
        </Text>
        <Text className="text-sm text-muted-foreground">
          {side === 'w' ? 'White' : 'Black'} to move · {beginner ? standing(tp.winBefore) : `${tp.symbolBefore} before this move`}
        </Text>
        {beginner && !outcome && (
          <Text className="text-xs text-muted-foreground">
            Moves are written as a piece letter and a square: K king, Q queen, R rook, B bishop, N knight, no letter for a pawn; x means takes.
          </Text>
        )}
      </View>

      <PuzzleBoard
        puzzle={puzzle}
        size={boardSize}
        outcome={outcome}
        onDone={onDone}
        wrongMessage={(uci) =>
          tp.kind === 'mistake' && uci === tp.played.uci ? "That's the move from the game. Look for something better." : undefined
        }
      />

      {outcome && (
        <Card className="gap-2 py-4">
          <CardHeader className="px-4">
            <View className="flex-row items-center justify-between">
              <CardTitle className="flex-1">
                {tp.kind === 'mistake' ? `${answer.san} was the move` : `${answer.san}${tp.mark}`}
                {beginner && <Text className="text-base font-normal text-muted-foreground"> ({sanWords(answer.san)})</Text>}
              </CardTitle>
              <Badge className="bg-secondary">
                <Text className="text-foreground">{OUTCOME[outcome]}</Text>
              </Badge>
            </View>
            {tp.kind === 'mistake' &&
              (beginner ? (
                <CardDescription>
                  In the game: {tp.label}
                  {tp.mark} ({sanWords(tp.played.san)}). Before it {standing(tp.winBefore)}; after it {standing(tp.winAfter)}.
                </CardDescription>
              ) : (
                <CardDescription>
                  In the game: {tp.label}
                  {tp.mark}, {tp.symbolBefore} → {tp.symbolAfter}
                </CardDescription>
              ))}
          </CardHeader>
          <CardContent className="gap-2 px-4">
            <Text style={SERIF} className="text-base leading-6">{tp.note}</Text>
            {tp.line && !beginner && <Text className="text-sm text-muted-foreground">Engine line: {tp.line}</Text>}
            {concept && (
              <Button variant="link" className="items-start px-0" onPress={() => router.push(`/concepts/${concept.id}`)}>
                <Text>Learn: {concept.title} →</Text>
              </Button>
            )}
            {endgame && (
              <Button variant="link" className="items-start px-0" onPress={() => router.push(`/endgames/${endgame.id}`)}>
                <Text>Endgame school: {endgame.title} →</Text>
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </View>
  );
}

function Takeaway({ lesson, outcomes, beginner }: { lesson: Lesson; outcomes: Record<number, Outcome>; beginner: boolean }) {
  const t = lesson.takeaway;
  const pattern = findPattern(useGames());
  const habit = beginner ? beginnerHabit(t.theme) : undefined;
  const concept = habit ? getConcept(habit.concept) : t.theme !== 'clean' ? conceptFor(t.theme) : undefined;
  const toReview = lesson.turningPoints.filter((tp) => tp.kind === 'mistake').length;
  return (
    <View className="gap-4">
      <View className="gap-1">
        <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">Your takeaway</Text>
        <Text className="text-2xl font-semibold tracking-tight">{habit?.heading ?? t.heading}</Text>
      </View>
      <Text style={SERIF} className="text-lg leading-7">{habit?.habit ?? t.principle}</Text>
      {t.total > 1 && (
        <Text className="text-sm text-muted-foreground">
          {t.count > 1
            ? `${t.count} of your ${t.total} slips in this game came from this.`
            : `Of your ${t.total} slips in this game, this one cost the most.`}
        </Text>
      )}
      {lesson.turningPoints.length > 0 && (
        <Card className="gap-2 py-4">
          <CardContent className="gap-2 px-4">
            {lesson.turningPoints.map((tp) => (
              <View key={tp.ply} className="flex-row justify-between">
                <Text className="font-bold">
                  {tp.label}
                  {tp.mark}
                </Text>
                <Text className="text-sm text-muted-foreground">{outcomes[tp.ply] ? OUTCOME[outcomes[tp.ply]] : 'Skipped'}</Text>
              </View>
            ))}
            {toReview > 0 && (
              <Text className="text-xs text-muted-foreground">
                Each turning point you finish goes into your Training deck and comes back in a few days.
              </Text>
            )}
          </CardContent>
        </Card>
      )}
      {pattern.ready && pattern.theme && (
        <Card className="gap-1 py-4">
          <CardContent className="gap-1 px-4">
            <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">Your pattern</Text>
            <Text className="font-bold">
              {THEMES[pattern.theme].noun} cost you in {pattern.games} of your last {pattern.of} games.
            </Text>
          </CardContent>
        </Card>
      )}
      {habit && concept && (
        <View className="gap-2">
          <Button variant="outline" onPress={() => router.push(`/concepts/${concept.id}`)}>
            <Text>Read: {concept.title}</Text>
          </Button>
          <Button variant="outline" onPress={() => router.push('/easy/free-piece')}>
            <Text>Easy puzzles: take the free piece</Text>
          </Button>
        </View>
      )}
      {!habit && concept && t.theme !== 'clean' && (
        <View className="gap-2">
          <Button variant="outline" onPress={() => router.push(`/concepts/${concept.id}`)}>
            <Text>Read: {concept.title}</Text>
          </Button>
          <Button variant="outline" onPress={() => router.push(`/practice/${t.theme}`)}>
            <Text>Practise with 40 puzzles</Text>
          </Button>
        </View>
      )}
    </View>
  );
}
