import { CastleButtons } from '@/components/castle-buttons';
import { BoardArrows, type Arrow } from '@/components/board-arrows';
import { Footer, GradeBadge, MoveIcon, RunBar } from '@/components/game-ui';
import { OUTCOME } from '@/components/puzzle-board';
import { PlayItOut } from '@/components/play-it-out';
import { ScenarioButton, ScenarioCard, useScene } from '@/components/scenario';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { createNativeEngine } from '@/engine/native-engine';
import { MOVE_COLOR } from '@/lib/move-badge';
import { getReview, useGame } from '@/lib/my-games';
import { momentPuzzle, noteMoment, useReplay, type Replay } from '@/lib/replay';
import { useGames } from '@/lib/store';
import { BOARD_COLORS } from '@/lib/theme';
import { CLASS_LABEL, evaluatePosition } from '@lib/analysis';
import { clockNote, clockOf } from '@lib/clock';
import { conceptFor, getConcept } from '@lib/concepts';
import { endgameFor } from '@lib/endgames';
import { THEMES } from '@lib/lesson';
import { EASY_SETS } from '@lib/easy-sets';
import { sanWords } from '@lib/levels';
import { inPlainWords, judgeTry, namesMove, nudge, plainLabel, plainTakeaway, prompt, worksToo, type Moment } from '@lib/moments';
import { findPattern } from '@lib/pattern';
import { habitFor, plainText } from '@lib/plain';
import { judge } from '@lib/practice';
import { inWords, scenarios, type Scenario } from '@lib/scenarios';
import type { Grade } from '@lib/srs';
import { NAME } from '@lib/tactics';
import { nobodys } from '@lib/tree';
import type { PositionEval } from '@lib/types';
import type { Engine } from '@lib/uci';
import { Chess, type Square } from 'chess.js';
import * as Haptics from 'expo-haptics';
import { Redirect, router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Clock, GitBranch, Share2 } from 'lucide-react-native';
import * as React from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import Chessboard, { type ChessboardRef, type MoveResult } from '@/components/chess-board';

// The moments of a review, one at a time: the position before your move, your try at a better one
// (a wrong try shows what it runs into), then why, with your move and the better one as arrows. After
// the last, one habit to take into the next game.

const RED = '#ff4d57';
const GREEN = '#2ed17a';
const GOLD = '#ffc83d';
const HINT = 'rgba(255, 200, 61, 0.55)';
const sq = (uci: string) => ({ from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square });

/** What a moment's habit is about: for a player just starting, what went wrong; otherwise its theme. */
const taught = (m: Moment) => (m.plain && m.plain.topic !== 'quiet' ? m.plain.topic : m.theme);

/** How long the engine looks at a try. It has the notes' depth to match, and you're waiting. */
const TRY = { depth: 16, ms: 400, giveUpMs: 8000 };

export default function MomentsScreen() {
  const { id, at, fresh } = useLocalSearchParams<{ id: string; at?: string; fresh?: string }>();
  const game = useGame(id);
  const [review] = React.useState(() => getReview(id));
  // Opened straight from a link before the game was reviewed: the review comes first.
  if (!game || !review) return <Redirect href={{ pathname: '/game/[id]', params: { id } }} />;
  return <Loaded game={game} review={review} at={Number(at) || 0} fresh={!!fresh} />;
}

function Loaded({ game, review, at, fresh }: { game: Replay['game']; review: Replay['review']; at: number; fresh: boolean }) {
  const replay = useReplay(game, review);
  if (!replay?.moments.length) return <Redirect href={{ pathname: '/game/[id]', params: { id: game.id } }} />;
  return <Moments replay={replay} at={at} fresh={fresh} />;
}

function Moments({ replay, at, fresh }: { replay: Replay; at: number; fresh: boolean }) {
  const { moments } = replay;
  const [i, setI] = React.useState(() =>
    Math.max(
      0,
      moments.findIndex((m) => m.ply === at)
    )
  );
  // How each went. Starts from what you've done before, unless you're replaying them all.
  const [grades, setGrades] = React.useState<Record<number, Grade>>(fresh ? {} : replay.tried);
  const evaluate = useTryEngine();
  const m = moments[i];

  const done = (moment: Moment, grade: Grade) => {
    setGrades((g) => ({ ...g, [moment.ply]: grade }));
    noteMoment(replay, moment, grade);
  };
  const again = (moment: Moment) => setGrades(({ [moment.ply]: _, ...rest }) => rest);

  return (
    <View className="flex-1">
      <Stack.Screen
        options={{
          title: m ? `Moment ${i + 1} of ${moments.length}` : 'One thing to take away',
          // Once it's answered: the board shows the best move.
          headerRight:
            m && grades[m.ply]
              ? () => (
                  <View className="flex-row gap-3">
                    <ShareMoment replay={replay} moment={m} />
                    <TryHere replay={replay} moment={m} />
                  </View>
                )
              : undefined,
        }}
      />
      <View className="px-4 pb-3 pt-1">
        <RunBar done={i + (m && grades[m.ply] ? 1 : 0)} total={moments.length} />
      </View>
      {m ? (
        <MomentStep
          key={m.ply}
          replay={replay}
          moment={m}
          // The habit is said once per theme, not on every moment.
          habit={m.kind === 'mistake' && !moments.slice(0, i).some((x) => taught(x) === taught(m))}
          grade={grades[m.ply]}
          evaluate={evaluate}
          onDone={(g) => done(m, g)}
          onAgain={() => again(m)}
          last={i === moments.length - 1}
          onNext={() => setI(i + 1)}
        />
      ) : (
        <Takeaway replay={replay} grades={grades} />
      )}
    </View>
  );
}

/** Sends the position to a friend as a question. */
function ShareMoment({ replay, moment }: { replay: Replay; moment: Moment }) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/game/[id]/share', params: { id: replay.game.id, at: String(moment.ply) } })}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel="Share this position"
      className="px-2">
      <Icon as={Share2} size={22} className="text-foreground" />
    </Pressable>
  );
}

/** Opens the position on the board where you move both sides. */
function TryHere({ replay, moment }: { replay: Replay; moment: Moment }) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/board', params: { game: replay.game.id, ply: String(moment.ply - 1), side: replay.side } })}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel="Try other moves here"
      className="px-2">
      <Icon as={GitBranch} size={22} className="text-foreground" />
    </Pressable>
  );
}

/**
 * The phone's Stockfish for judging tries, started with the screen so the first one doesn't wait for
 * it. Null when it can't answer: the try is then neither right nor wrong.
 */
function useTryEngine() {
  const engine = React.useRef<Engine | null>(null);
  // Held only while this screen is in front: the board and the bot, opened from here, use it too.
  useFocusEffect(
    React.useCallback(() => {
      engine.current = createNativeEngine(1);
      return () => {
        engine.current?.terminate();
        engine.current = null;
      };
    }, [])
  );
  return React.useCallback(async (fen: string): Promise<PositionEval | null> => {
    const e = engine.current;
    if (!e) return null;
    const giveUp = new Promise<null>((r) => setTimeout(() => r(null), TRY.giveUpMs));
    return Promise.race([evaluatePosition(e, fen, TRY.depth, TRY.ms).catch(() => null), giveUp]);
  }, []);
}

/** What's on the board while you look for the move. */
type Trying = 'look' | 'checking' | 'wrong' | 'unchecked' | 'found';

function MomentStep({
  replay,
  moment: m,
  habit,
  grade,
  evaluate,
  onDone,
  onAgain,
  last,
  onNext,
}: {
  replay: Replay;
  moment: Moment;
  habit: boolean;
  grade?: Grade;
  evaluate: (fen: string) => Promise<PositionEval | null>;
  onDone: (g: Grade) => void;
  onAgain: () => void;
  last: boolean;
  onNext: () => void;
}) {
  const { game, review, side, beginner } = replay;
  const { width } = useWindowDimensions();
  const size = Math.floor((width - 32) / 8) * 8;
  const board = React.useRef<ChessboardRef>(null);
  const scroll = React.useRef<ScrollView>(null);
  const before = review.evals[m.ply - 1];
  const mr = review.moves[m.ply - 1];
  const prior = review.moves[m.ply - 2]?.uci;
  const solved = !!grade;
  // A new object when the answer is in (or you try again), so the board goes back to the position.
  const base = React.useMemo(() => ({ fen: m.fen, lastMove: prior ? sq(prior) : undefined, solved }), [m.fen, prior, solved]);
  const [scene, setScene] = useScene(board, base);
  const puzzle = React.useMemo(() => momentPuzzle(replay, m), [replay, m]);
  const answer = m.answer!;
  // How the clock stood at a mistake of yours. Told once it's answered: before that it's only a distraction.
  const time = React.useMemo(() => {
    const clock = m.kind === 'mistake' && !nobodys(game) ? clockOf(game.pgn, review.moves.length) : undefined;
    return clock && clockNote(clock, m.ply - 1);
  }, [game, review, m]);

  const alive = React.useRef(true);
  const [trying, setTryingState] = React.useState<Trying>('look');
  const now = React.useRef<Trying>('look'); // read in onMove, which can fire before a re-render
  const still = (t: Trying) => alive.current && now.current === t;
  const setTrying = (t: Trying) => {
    now.current = t;
    setTryingState(t);
  };
  const [misses, setMisses] = React.useState(0);
  // 0: none, 1: where to look, 2: which piece. Just starting: the first comes with the position.
  const [hint, setHint] = React.useState(beginner ? 1 : 0);
  const [message, setMessage] = React.useState<string>();
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
    };
  }, []);
  const later = (f: () => void, ms: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(f, ms);
  };

  // The piece to move, lit up by the second hint whenever the position is back on the board.
  React.useEffect(() => {
    if (!grade && hint >= 2 && trying === 'look') board.current?.highlight({ square: answer.from as Square, color: HINT });
  }, [grade, hint, trying, answer.from]);

  function found(said?: string) {
    setTrying('found');
    setMessage(said ?? 'That’s the move.');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    const helped = misses > 0 || hint > (beginner ? 1 : 0);
    later(() => onDone(helped ? 'solved' : 'first-try'), said ? 1300 : 750);
  }

  async function onMove({ move }: MoveResult) {
    if (grade || now.current !== 'look' || move.color !== side) return; // replies we play come through here too
    const uci = move.from + move.to + (move.promotion ?? '');
    if (puzzle && judge(puzzle, 0, m.fen, uci).ok) return found(uci === answer.uci ? undefined : worksToo(move.san, beginner));
    setTrying('checking');
    setMessage(undefined);
    // The move from the game was looked at in the review; anything else gets a quick look now.
    const after = uci === m.played.uci ? review.evals[m.ply] : await evaluate(move.after);
    if (!still('checking')) return;
    const v = after && judgeTry(m, before, uci, after, beginner);
    if (v?.ok) return found(v.message);
    if (!v) {
      // No answer from the engine: the move may be fine, so it isn't called wrong or counted.
      setTrying('unchecked');
      setMessage(`${move.san} isn't the review's move, and the phone couldn't check it this time.`);
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
    setMisses((n) => n + 1);
    setTrying('wrong');
    setMessage(v.message);
    const { reply } = v;
    if (reply) later(() => board.current?.move({ ...sq(reply), promotion: reply[4] as never }), 450);
  }

  const back = () => {
    clearTimeout(timer.current);
    board.current?.resetBoard(base.fen, { lastMove: base.lastMove ?? null });
  };
  const play = (s: Scenario) => {
    scroll.current?.scrollTo({ y: 0, animated: true }); // the board, which the note may have scrolled away
    setScene({ s, step: 0, playing: true });
  };
  function startOver() {
    setTrying('look');
    setMisses(0);
    setHint(beginner ? 1 : 0);
    setMessage(undefined);
    setScene(null);
    scroll.current?.scrollTo({ y: 0, animated: true });
    onAgain();
  }
  function tryAgain() {
    back();
    setMessage(undefined);
    setTrying('look');
  }
  function show() {
    back();
    setMessage(undefined);
    setTrying('found');
    later(() => {
      board.current?.move({ ...sq(answer.uci), promotion: answer.uci[4] as never });
      later(() => onDone('revealed'), 850);
    }, 350);
  }

  const arrows: Arrow[] =
    !grade || scene ? [] : [...(m.kind === 'mistake' ? [{ ...sq(m.played.uci), color: RED }] : []), { from: answer.from, to: answer.to, color: GREEN }];
  const piece = new Chess(m.fen).get(answer.from as Square);
  const toMove = `Move ${m.fen.split(' ')[5]} · ${side === 'w' ? 'White' : 'Black'} to play`;

  return (
    <>
      <ScrollView ref={scroll} contentContainerClassName="gap-3 px-4 pb-6" contentInsetAdjustmentBehavior="never">
        {grade ? (
          <View className="min-h-[72px] flex-row items-center gap-3">
            <MoveIcon cls={m.cls} size={36} />
            <View className="flex-1">
              <Text className="text-xl font-black" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                {beginner ? plainLabel(m) : m.label}
              </Text>
              <Text style={{ color: MOVE_COLOR[m.cls] }} className="text-sm font-extrabold">
                {CLASS_LABEL[m.cls]}
              </Text>
            </View>
            <GradeBadge grade={grade}>{OUTCOME[grade]}</GradeBadge>
          </View>
        ) : (
          <View className="min-h-[72px] gap-0.5">
            <Text className="text-xl font-black">{toMove}</Text>
            <Text className="leading-5 text-muted-foreground">{prompt(m)}</Text>
          </View>
        )}

        <View style={{ width: size, height: size }} className="self-center overflow-hidden rounded-[6px]">
          <Chessboard
            ref={board}
            boardSize={size}
            fen={m.fen}
            flipped={side === 'b'}
            colors={BOARD_COLORS}
            durations={{ move: 140 }}
            gestureEnabled={!grade && trying === 'look'}
            onMove={onMove}
          />
          {arrows.length > 0 && <BoardArrows size={size} flipped={side === 'b'} arrows={arrows} />}
        </View>

        {grade ? (
          scene ? (
            <ScenarioCard scene={scene} words={beginner} onStep={(n) => setScene({ ...scene, step: n, playing: false })} />
          ) : (
            <Why replay={replay} moment={m} habit={habit} time={time}>
              {(beginner ? scenarios(review, mr, side).map((l) => inWords(l, true)) : scenarios(review, mr, side)).map((l) => (
                <ScenarioButton key={l.kind} scenario={l} words={beginner} onPress={() => play(l)} />
              ))}
            </Why>
          )
        ) : trying === 'wrong' || trying === 'unchecked' || trying === 'found' ? (
          <Card className="gap-1 px-4 py-3" style={{ borderLeftWidth: 4, borderLeftColor: trying === 'wrong' ? RED : trying === 'unchecked' ? GOLD : GREEN }}>
            <Text className="leading-6" accessibilityLiveRegion="polite">
              {message ?? 'Watch the move.'}
            </Text>
          </Card>
        ) : (
          <Card className="gap-1 px-4 py-3">
            <Text className="leading-6 text-muted-foreground" accessibilityLiveRegion="polite">
              {trying === 'checking'
                ? 'Checking your move…'
                : m.kind === 'mistake'
                  ? `${nobodys(game) ? (side === 'w' ? game.white : game.black) : 'You'} played ${m.label}${beginner ? ` (${sanWords(m.played.san)})` : ''} in the game. Drag a piece to try something else.`
                  : 'Drag a piece to play the move.'}
            </Text>
            {trying === 'look' && <CastleButtons fen={m.fen} onCastle={(uci) => board.current?.move(sq(uci))} />}
            {hint >= 1 && trying === 'look' && (
              <Text className="font-semibold leading-6 text-gold">{hint >= 2 && piece ? `Move your ${NAME[piece.type]} on ${answer.from}.` : nudge(m)}</Text>
            )}
          </Card>
        )}
      </ScrollView>

      <Footer>
        {scene ? (
          <>
            <Button variant="secondary" className="flex-1" onPress={() => setScene({ ...scene, step: 0, playing: true })}>
              <Text>Replay</Text>
            </Button>
            <Button className="flex-1" onPress={() => setScene(null)}>
              <Text>Back to the note</Text>
            </Button>
          </>
        ) : grade ? (
          <>
            <Button variant="secondary" className="flex-1" onPress={startOver}>
              <Text>Try it again</Text>
            </Button>
            <Button className="flex-1" onPress={onNext}>
              <Text>{last ? 'Finish' : 'Next moment'}</Text>
            </Button>
          </>
        ) : (
          <>
            <Button variant="secondary" className="flex-1" disabled={trying === 'found' || trying === 'checking'} onPress={show}>
              <Text>Show me</Text>
            </Button>
            {trying === 'wrong' || trying === 'unchecked' ? (
              <Button className="flex-1" onPress={tryAgain}>
                <Text>Try again</Text>
              </Button>
            ) : (
              <Button variant="gold" className="flex-1" disabled={trying !== 'look' || hint >= 2} onPress={() => setHint((h) => h + 1)}>
                <Text>{hint === 0 ? 'Hint' : 'Another hint'}</Text>
              </Button>
            )}
          </>
        )}
      </Footer>
    </>
  );
}

/** Why the move was wrong and the other one better, with the lines to play out (`children`). */
function Why({ replay, moment: m, habit, time, children }: { replay: Replay; moment: Moment; habit: boolean; time?: string; children: React.ReactNode }) {
  const { review, side, beginner } = replay;
  const mr = review.moves[m.ply - 1];
  const answer = m.answer!;
  // Just starting: the note in words, then the better move, and one habit.
  const note = m.plain ? plainText(m.plain) : mr.explanation;
  const plain = m.kind === 'mistake' && m.plain ? habitFor(m.plain.topic, m.theme) : undefined;
  const concept = plain ? getConcept(plain.concept) : m.kind === 'mistake' && m.theme ? conceptFor(m.theme) : undefined;
  const endgame = m.kind === 'mistake' && m.phase === 'endgame' ? endgameFor(m.fen, side) : undefined;
  return (
    <Card className="gap-3 px-4 py-4">
      {note ? <Text className="leading-6">{note}</Text> : null}
      {m.kind === 'mistake' && !namesMove(note, answer.san) && (
        <Text className="font-bold text-primary">
          Better was {answer.san}
          {beginner ? ` (${sanWords(answer.san)})` : ''}.
        </Text>
      )}
      {time && (
        <View className="flex-row items-center gap-2">
          <Icon as={Clock} size={16} className="text-muted-foreground" />
          <Text className="flex-1 leading-5 text-muted-foreground">{time}</Text>
        </View>
      )}
      {m.escaped && (
        <Text className="leading-6 text-muted-foreground">
          You got away with it: they played {beginner ? inPlainWords(m.escaped.played) : m.escaped.played} and missed{' '}
          {beginner ? inPlainWords(m.escaped.missed) : m.escaped.missed}.
        </Text>
      )}
      {habit && (plain || m.theme) && (
        <Text className="text-sm font-semibold leading-5 text-gold">{plain ? plain.habit : THEMES[m.theme!].principle}</Text>
      )}
      {React.Children.count(children) > 0 && <View className="gap-2">{children}</View>}
      {m.kind === 'mistake' && (
        <PlayItOut
          start={m.fen}
          side={side}
          from={{ title: `From your game, move ${m.fen.split(' ')[5]}`, plan: `Better than ${m.played.san} was ${answer.san}.` }}
        />
      )}
      {concept && (
        <Button variant="link" className="h-auto justify-start px-0 py-1" onPress={() => router.push(`/concepts/${concept.id}`)}>
          <Text>Learn: {concept.title} →</Text>
        </Button>
      )}
      {endgame && (
        <Button variant="link" className="h-auto justify-start px-0 py-1" onPress={() => router.push(`/endgames/${endgame.id}`)}>
          <Text>Endgame school: {endgame.title} →</Text>
        </Button>
      )}
    </Card>
  );
}

/** After the last moment: one habit, how the moments went, and where to practise it. */
function Takeaway({ replay, grades }: { replay: Replay; grades: Record<number, Grade> }) {
  const { lesson, moments, beginner, sample } = replay;
  const t = lesson.takeaway;
  const pattern = findPattern(useGames());
  const habit = beginner ? plainTakeaway(moments, t.theme) : undefined;
  const concept = habit ? getConcept(habit.concept) : t.theme !== 'clean' ? conceptFor(t.theme) : undefined;
  const kept = !sample && moments.some((m) => m.kind === 'mistake' && grades[m.ply]);
  return (
    <>
      <ScrollView contentContainerClassName="gap-4 px-4 pb-6" contentInsetAdjustmentBehavior="never">
        <View className="gap-2 rounded-3xl border-b-4 border-gold-lip bg-gold/15 p-5">
          <Text className="text-2xl font-black tracking-tight text-gold">{habit?.heading ?? t.heading}</Text>
          <Text className="text-lg font-semibold leading-7">{habit?.habit ?? t.principle}</Text>
          {habit?.from && <Text className="text-sm text-muted-foreground">From {plainLabel(habit.from).replace('Move', 'move')}.</Text>}
          {!habit && t.total > 1 && (
            <Text className="text-sm text-muted-foreground">
              {t.count > 1
                ? `${t.count} of your ${t.total} slips in this game came from this.`
                : `Of your ${t.total} slips in this game, this one cost the most.`}
            </Text>
          )}
        </View>
        <Card className="gap-0 overflow-hidden py-0">
          {moments.map((m, i) => (
            <View key={m.ply} className={`flex-row items-center gap-3 px-4 py-3 ${i ? 'border-t border-border' : ''}`}>
              <MoveIcon cls={m.cls} size={26} />
              <Text className="flex-1 font-extrabold">{beginner ? plainLabel(m) : m.label}</Text>
              {grades[m.ply] ? (
                <GradeBadge grade={grades[m.ply]}>{OUTCOME[grades[m.ply]]}</GradeBadge>
              ) : (
                <Text className="text-sm text-muted-foreground">Skipped</Text>
              )}
            </View>
          ))}
        </Card>
        {kept && (
          <Text className="px-1 text-sm text-muted-foreground">
            The mistakes you replayed are in Training now. They come back over the next few days, until you find them first time.
          </Text>
        )}
        {!sample && pattern.ready && pattern.theme && (
          <Card className="gap-1 px-4 py-4">
            <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">Your pattern</Text>
            <Text className="font-bold">
              {THEMES[pattern.theme].noun} cost you in {pattern.games} of your last {pattern.of} games.
            </Text>
          </Card>
        )}
        {concept && (
          <View className="gap-2">
            {habit ? (
              <Button variant="outline" onPress={() => router.push(`/easy/${habit.puzzles}`)}>
                <Text>Easy puzzles: {EASY_SETS[habit.puzzles].title.toLowerCase()}</Text>
              </Button>
            ) : (
              t.theme !== 'clean' && (
                <Button variant="outline" onPress={() => router.push(`/practice/${t.theme}`)}>
                  <Text>Practise with 40 puzzles</Text>
                </Button>
              )
            )}
            <Button variant="outline" onPress={() => router.push(`/concepts/${concept.id}`)}>
              <Text>Read: {concept.title}</Text>
            </Button>
          </View>
        )}
      </ScrollView>
      <Footer>
        <Button className="flex-1" onPress={() => router.back()}>
          <Text>Done</Text>
        </Button>
      </Footer>
    </>
  );
}
