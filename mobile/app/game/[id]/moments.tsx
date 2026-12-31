import { CastleButtons } from '@/components/castle-buttons';
import { BoardArrows, type Arrow } from '@/components/board-arrows';
import type { BoardBadge } from '@/components/board/badge';
import { CoachSays, CoachTile } from '@/components/coach';
import { Footer, GradeBadge, MoveIcon } from '@/components/game-ui';
import { Controls, Prompt, ReadMore, Stage, StageBody, useStageBoard, type Said } from '@/components/stage';
import { OUTCOME } from '@/components/puzzle-board';
import { PlayItOut } from '@/components/play-it-out';
import { ScenarioButton, ScenarioCard, useScene } from '@/components/scenario';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Panel } from '@/components/ui/raised';
import { Text } from '@/components/ui/text';
import { createNativeEngine } from '@/engine/native-engine';
import { MOVE_COLOR } from '@/lib/move-badge';
import { getReview, useGame } from '@/lib/my-games';
import { pop } from '@/lib/motion';
import { momentPuzzle, noteMoment, useReplay, type Replay } from '@/lib/replay';
import { play as playSound } from '@/lib/sound';
import { useGames } from '@/lib/store';
import { CLASS_LABEL, evaluatePosition } from '@lib/analysis';
import { clockNote, clockOf } from '@lib/clock';
import { conceptFor, getConcept } from '@lib/concepts';
import { endgameFor } from '@lib/endgames';
import { THEMES } from '@lib/lesson';
import { EASY_SETS } from '@lib/easy-sets';
import { moveSaid, sanWords } from '@lib/levels';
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
import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Clock, Eye, GitBranch, Lightbulb, Share2 } from 'lucide-react-native';
import * as React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Chessboard, { type ChessboardRef, type MoveResult } from '@/components/chess-board';

// The moments of a review, one at a time: the position before your move, your try at a better one
// (a wrong try shows what it runs into), then why, with your move and the better one as arrows. After
// the last, one habit to take into the next game.

const RED = '#ff4d57';
const GREEN = '#2ed17a';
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
  const [first] = React.useState(m?.ply); // the one the screen opened on: the others slide in

  const done = (moment: Moment, grade: Grade) => {
    setGrades((g) => ({ ...g, [moment.ply]: grade }));
    noteMoment(replay, moment, grade);
  };
  const again = (moment: Moment) => setGrades(({ [moment.ply]: _, ...rest }) => rest);

  if (!m) return <Takeaway replay={replay} grades={grades} />;
  const answered = !!grades[m.ply];
  return (
    <Stage
      done={i + (answered ? 1 : 0)}
      total={moments.length}
      count={`${i + 1}/${moments.length}`}
      // Once it's answered: the board shows the best move.
      right={
        answered ? (
          <>
            <ShareMoment replay={replay} moment={m} />
            <TryHere replay={replay} moment={m} />
          </>
        ) : undefined
      }>
      <MomentStep
        key={m.ply}
        still={m.ply === first}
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
    </Stage>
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
      className="px-1.5">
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
      className="px-1.5">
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
  still: opened,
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
  still: boolean;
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
  const size = useStageBoard();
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
  const [badge, setBadge] = React.useState<BoardBadge>();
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

  function found(at?: string, said?: string) {
    setTrying('found');
    if (at) setBadge({ square: at, mark: 'right' });
    playSound('right');
    setMessage(said ?? 'That’s the move.');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    const helped = misses > 0 || hint > (beginner ? 1 : 0);
    later(() => onDone(helped ? 'solved' : 'first-try'), said ? 1300 : 750);
  }

  async function onMove({ move }: MoveResult) {
    if (grade || now.current !== 'look' || move.color !== side) return; // replies we play come through here too
    const uci = move.from + move.to + (move.promotion ?? '');
    if (puzzle && judge(puzzle, 0, m.fen, uci).ok) return found(move.to, uci === answer.uci ? undefined : worksToo(move.san, beginner));
    setTrying('checking');
    setMessage(undefined);
    // The move from the game was looked at in the review; anything else gets a quick look now.
    const after = uci === m.played.uci ? review.evals[m.ply] : await evaluate(move.after);
    if (!still('checking')) return;
    const v = after && judgeTry(m, before, uci, after, beginner);
    if (v?.ok) return found(move.to, v.message);
    if (!v) {
      // No answer from the engine: the move may be fine, so it isn't called wrong or counted.
      setTrying('unchecked');
      setMessage(`${moveSaid(move.san, beginner)} isn’t the review’s move, and the phone couldn’t check it this time.`);
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
    playSound('wrong');
    setBadge({ square: move.to, mark: 'wrong' });
    setMisses((n) => n + 1);
    setTrying('wrong');
    setMessage(v.message);
    const { reply } = v;
    if (reply)
      later(() => {
        setBadge(undefined);
        void board.current?.move({ ...sq(reply), promotion: reply[4] as never });
      }, 700);
  }

  const back = () => {
    clearTimeout(timer.current);
    setBadge(undefined);
    board.current?.resetBoard(base.fen, { lastMove: base.lastMove ?? null });
  };
  const playLine = (s: Scenario) => {
    scroll.current?.scrollTo({ y: 0, animated: true }); // the board, which the note may have scrolled away
    setScene({ s, step: 0, playing: true });
  };
  function startOver() {
    setBadge(undefined);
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

  const yours: Arrow[] = m.kind === 'mistake' ? [{ ...sq(m.played.uci), color: RED }] : [];
  const arrows: Arrow[] = scene ? [] : grade ? [...yours, { from: answer.from, to: answer.to, color: GREEN }] : trying === 'look' ? yours : [];
  const piece = new Chess(m.fen).get(answer.from as Square);
  const [state, ask] = splitPrompt(prompt(m));
  const where = `Move ${m.fen.split(' ')[5]} · ${state.replace(/\.$/, '')}`;
  const inGame = `${nobodys(game) ? (side === 'w' ? game.white : game.black) : 'You'} played ${beginner ? sanWords(m.played.san) : m.label}.`;
  const say: Said =
    trying === 'wrong'
      ? { text: message ?? '', tone: 'wrong' }
      : trying === 'unchecked'
        ? { text: message ?? '', tone: 'hint' }
        : trying === 'found'
          ? { text: message ?? 'Watch the move.', tone: message ? 'right' : undefined }
          : trying === 'checking'
            ? { text: 'Checking your move…' }
            : hint >= 1
              ? { text: hint >= 2 && piece ? `Move your ${NAME[piece.type]} on ${answer.from}.` : nudge(m), tone: 'hint' }
              : { text: 'Move a piece to try it.' };

  return (
    <StageBody
      still={opened}
      scroll={scroll}
      prompt={
        grade ? (
          <View className="h-[84px] flex-row items-center gap-3 px-4">
            <MoveIcon cls={m.cls} size={52} />
            <View className="flex-1 gap-0.5">
              <Text style={{ color: MOVE_COLOR[m.cls] }} className="text-[13px] font-extrabold">
                {CLASS_LABEL[m.cls]}
              </Text>
              <Text className="text-[22px] font-black leading-[27px] tracking-tight" numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7}>
                {beginner ? plainLabel(m) : m.label}
              </Text>
            </View>
            <GradeBadge grade={grade}>{OUTCOME[grade]}</GradeBadge>
          </View>
        ) : (
          // As tall as the answer that takes its place, so the board stays where it is.
          <View className="h-[84px] justify-center">
            <Prompt side={side} eyebrow={where} title={ask}>
              {m.kind === 'mistake' ? inGame : undefined}
            </Prompt>
          </View>
        )
      }
      board={
        <View style={{ width: size, height: size }}>
          <Chessboard
            ref={board}
            boardSize={size}
            fen={m.fen}
            flipped={side === 'b'}
            gestureEnabled={!grade && trying === 'look'}
            badge={grade ? undefined : badge}
            onMove={onMove}>
            {arrows.length > 0 && (
              <Animated.View entering={FadeIn.delay(280).duration(180)} className="absolute inset-0" pointerEvents="none">
                <BoardArrows size={size} flipped={side === 'b'} arrows={arrows} />
              </Animated.View>
            )}
          </Chessboard>
        </View>
      }
      say={grade ? null : say}
      below={
        !grade ? undefined : scene ? (
          <ScenarioCard scene={scene} words={beginner} onStep={(n) => setScene({ ...scene, step: n, playing: false })} />
        ) : (
          <Why replay={replay} moment={m} habit={habit} time={time}>
            {scenarios(review, mr, side).map((l) => {
              const line = beginner ? inWords(l, true) : l;
              return <ScenarioButton key={l.kind} scenario={line} words={beginner} onPress={() => playLine(line)} />;
            })}
          </Why>
        )
      }
      actions={
        scene ? (
          <View className="flex-row gap-2.5">
            <Button variant="secondary" className="flex-1" onPress={() => setScene({ ...scene, step: 0, playing: true })}>
              <Text>Replay</Text>
            </Button>
            <Button className="flex-1" onPress={() => setScene(null)}>
              <Text>Back</Text>
            </Button>
          </View>
        ) : grade ? (
          <View className="flex-row gap-2.5">
            <Button variant="secondary" className="flex-1" onPress={startOver}>
              <Text>Try it again</Text>
            </Button>
            <Button className="flex-1" onPress={onNext}>
              <Text>{last ? 'Finish' : 'Next'}</Text>
            </Button>
          </View>
        ) : trying === 'wrong' || trying === 'unchecked' ? (
          <View className="flex-row gap-2.5">
            <Button variant="secondary" className="flex-1" onPress={show}>
              <Text>Show me</Text>
            </Button>
            <Button className="flex-1" onPress={tryAgain}>
              <Text>Try again</Text>
            </Button>
          </View>
        ) : (
          <View className="gap-3">
            {trying === 'look' && <CastleButtons fen={m.fen} onCastle={(uci) => board.current?.move(sq(uci))} />}
            <Controls
              items={[
                { label: hint === 0 ? 'Hint' : 'Another hint', icon: Lightbulb, off: trying !== 'look' || hint >= 2, onPress: () => setHint((h) => h + 1) },
                { label: 'Show me', icon: Eye, off: trying !== 'look', onPress: show },
              ]}
            />
          </View>
        )
      }
    />
  );
}

/** "You're winning here. Find the move…" as its two sentences: how it stands, and what to do. */
const splitPrompt = (text: string) => {
  const cut = text.indexOf('. ') + 1;
  return [text.slice(0, cut), text.slice(cut + 1)] as const;
};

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
    <View className="gap-4">
      <CoachSays>
        {note ? <Text className="leading-6">{note}</Text> : null}
        {m.kind === 'mistake' && !namesMove(note, answer.san) && (
          <Text className="font-extrabold leading-6 text-primary">
            Better was {answer.san}
            {beginner ? ` (${sanWords(answer.san)})` : ''}.
          </Text>
        )}
        {m.escaped && (
          <Text className="leading-6 text-muted-foreground">
            You got away with it: they played {beginner ? inPlainWords(m.escaped.played) : m.escaped.played} and missed{' '}
            {beginner ? inPlainWords(m.escaped.missed) : m.escaped.missed}.
          </Text>
        )}
        {time && (
          <View className="flex-row gap-2">
            <Icon as={Clock} size={16} className="mt-[3px] text-muted-foreground" />
            <Text className="flex-1 text-[15px] leading-[21px] text-muted-foreground">{time}</Text>
          </View>
        )}
        {habit && (plain || m.theme) && <Text className="font-bold leading-6 text-gold">{plain ? plain.habit : THEMES[m.theme!].principle}</Text>}
      </CoachSays>
      {React.Children.count(children) > 0 && <View className="gap-2.5">{children}</View>}
      {m.kind === 'mistake' && (
        <PlayItOut
          start={m.fen}
          side={side}
          from={{ title: `From your game, move ${m.fen.split(' ')[5]}`, plan: `Better than ${m.played.san} was ${answer.san}.` }}
        />
      )}
      {concept && <ReadMore title={concept.title} onPress={() => router.push(`/concepts/${concept.id}`)} />}
      {endgame && <ReadMore title={endgame.title} onPress={() => router.push(`/endgames/${endgame.id}`)} />}
    </View>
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
  const insets = useSafeAreaInsets();
  React.useEffect(() => playSound('done'), []);
  return (
    <View className="flex-1 bg-background">
      <ScrollView contentContainerClassName="gap-5 px-4 pb-6" contentContainerStyle={{ paddingTop: insets.top + 28 }} contentInsetAdjustmentBehavior="never">
        <View className="items-center gap-4">
          <Animated.View entering={pop()}>
            <CoachTile size={112} color="#ffc83d" />
          </Animated.View>
          <Text className="text-[13px] font-bold text-muted-foreground">One thing to take away</Text>
        </View>
        <Panel tone="gold" className="gap-2 p-5">
          <Text className="text-[26px] font-black leading-[31px] tracking-tight text-gold" accessibilityRole="header">
            {habit?.heading ?? t.heading}
          </Text>
          <Text className="text-[17px] font-semibold leading-6">{habit?.habit ?? t.principle}</Text>
          {habit?.from && <Text className="text-[13px] text-foreground/70">From {plainLabel(habit.from).replace('Move', 'move')}.</Text>}
          {!habit && t.total > 1 && (
            <Text className="text-[13px] text-foreground/70">
              {t.count > 1
                ? `${t.count} of your ${t.total} slips in this game came from this.`
                : `Of your ${t.total} slips in this game, this one cost the most.`}
            </Text>
          )}
        </Panel>
        <Panel className="gap-0 py-1">
          {moments.map((m, i) => (
            <View key={m.ply} className={`flex-row items-center gap-3 py-3 ${i ? 'border-t border-border' : ''}`}>
              <MoveIcon cls={m.cls} size={28} />
              <Text className="flex-1 font-extrabold">{beginner ? plainLabel(m) : m.label}</Text>
              {grades[m.ply] ? (
                <GradeBadge grade={grades[m.ply]}>{OUTCOME[grades[m.ply]]}</GradeBadge>
              ) : (
                <Text className="text-sm text-muted-foreground">Skipped</Text>
              )}
            </View>
          ))}
        </Panel>
        {kept && (
          <Text className="px-1 text-sm text-muted-foreground">
            The mistakes you replayed are in Training now. They come back over the next few days, until you find them first time.
          </Text>
        )}
        {!sample && pattern.ready && pattern.theme && (
          <Panel className="gap-1">
            <Text className="text-[13px] font-bold text-muted-foreground">Your pattern</Text>
            <Text className="font-bold">
              {THEMES[pattern.theme].noun} cost you in {pattern.games} of your last {pattern.of} games.
            </Text>
          </Panel>
        )}
        {concept && (
          <View className="gap-2">
            {habit ? (
              <Button variant="secondary" onPress={() => router.push(`/easy/${habit.puzzles}`)}>
                <Text>Easy puzzles: {EASY_SETS[habit.puzzles].title.toLowerCase()}</Text>
              </Button>
            ) : (
              t.theme !== 'clean' && (
                <Button variant="secondary" onPress={() => router.push(`/practice/${t.theme}`)}>
                  <Text>Practise with 40 puzzles</Text>
                </Button>
              )
            )}
            <Button variant="secondary" onPress={() => router.push(`/concepts/${concept.id}`)}>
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
    </View>
  );
}
