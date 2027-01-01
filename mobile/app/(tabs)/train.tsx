import type { PieceCode } from '@/components/board/geometry';
import { MiniBoard } from '@/components/board/mini';
import { Row, Section, type Position } from '@/components/list';
import { ScreenHeader, SectionTitle, Tile } from '@/components/game-ui';
import { PatternCard } from '@/components/pattern-card';
import { NextStepCard } from '@/components/start-here';
import { Button } from '@/components/ui/button';
import { Panel, Raised } from '@/components/ui/raised';
import { Text } from '@/components/ui/text';
import { usePath } from '@/lib/basics-progress';
import { useLevel } from '@/lib/level';
import { useDueLines, useLines, useLinesWork } from '@/lib/lines';
import { BASIC_MATES, EASY_LIST, THEME_LIST, THEME_SIZE } from '@/lib/lists';
import { conceptPosition, easyPosition, endgamePosition, openingPosition, spotPosition, themePosition } from '@/lib/positions';
import { useBasics, useDeck, useEndgames, usePractice, useTraps } from '@/lib/store';
import { CONCEPTS, getConcept } from '@lib/concepts';
import { EASY_SETS, easyPuzzles } from '@lib/easy-sets';
import { ENDGAMES, getEndgame } from '@lib/endgames';
import { THEMES } from '@lib/lesson';
import type { Level } from '@lib/levels';
import type { Theme } from '@lib/positional';
import { habitTitle } from '@lib/line-notes';
import { deckStatus, whenDue } from '@lib/srs';
import { TRAPS } from '@lib/traps';
import { router, type Href } from 'expo-router';
import * as React from 'react';
import { Dimensions, ScrollView, View } from 'react-native';

// Everything that comes after the lessons, in the order your level needs it. Just starting: the
// Start here path, easy puzzles and the basic mates first, every other school folded below. Improving:
// your pattern, your turning points, puzzles by theme. Club: openings and endgames come up front.
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export default function TrainScreen() {
  useLinesWork(1000);
  const level = useLevel();
  const [more, setMore] = React.useState(false);
  const sections: Record<Level, React.ReactNode[]> = {
    beginner: [
      <StartHereCard key="path" />,
      <WorkoutCard key="workout" small />,
      <DeckCard key="deck" hideEmpty />,
      <YourOpenings key="openings" fixOnly />,
      <EasyPuzzles key="easy" />,
      <BlunderCheckCard key="check" />,
      <BasicMates key="mates" />,
    ],
    improving: [
      <WorkoutCard key="workout" />,
      <BlunderCheckCard key="check" />,
      <PatternCard key="pattern" />,
      <DeckCard key="deck" />,
      <Themes key="themes" />,
      <Library key="lib" order={['lines', 'openings', 'endgames', 'traps', 'concepts', 'basics']} />,
    ],
    club: [
      <WorkoutCard key="workout" />,
      <PatternCard key="pattern" />,
      <DeckCard key="deck" />,
      <YourOpenings key="openings" />,
      <BlunderCheckCard key="check" />,
      <Library key="lib" order={['openings', 'endgames', 'traps', 'concepts', 'basics']} />,
      <Themes key="themes" />,
    ],
  };

  return (
    <>
      <ScrollView contentContainerClassName="gap-5 px-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <ScreenHeader title="Train" />
        {sections[level]}
        {level === 'beginner' &&
          (more ? (
            <>
              <SectionTitle>When you're ready</SectionTitle>
              <PatternCard />
              <Themes />
              <Library order={['lines', 'openings', 'endgames', 'traps', 'concepts']} />
            </>
          ) : (
            <Button variant="outline" onPress={() => setMore(true)}>
              <Text>When you're ready: every other school ›</Text>
            </Button>
          ))}
      </ScrollView>
    </>
  );
}

/** Something to train, as a card with its board: the whole card opens it. */
function TrainCard({
  position,
  title,
  children,
  onPress,
  accent,
}: {
  position: Position;
  title: string;
  children: React.ReactNode;
  onPress: () => void;
  accent?: string;
}) {
  return (
    <Raised onPress={onPress} className="flex-row items-center gap-3.5 rounded-3xl bg-card p-3.5">
      <MiniBoard {...position} size={84} />
      <View className="flex-1 gap-0.5">
        {accent ? <Text className="text-[13px] font-extrabold text-gold">{accent}</Text> : null}
        <Text className="text-[17px] font-black leading-[22px]">{title}</Text>
        <Text className="text-[13px] leading-[18px] text-muted-foreground">{children}</Text>
      </View>
    </Raised>
  );
}

/** Ten positions from everything there is, for when you don't want to pick. The one big button on Train. */
function WorkoutCard({ small }: { small?: boolean }) {
  const practice = usePractice();
  const themes = THEME_LIST.slice(0, 3);
  // Under the path there's one big button already.
  if (small) {
    return (
      <TrainCard position={themePosition(themes[1], practice[themes[1]]?.solved)!} title="Mixed workout" onPress={() => router.push('/workout')}>
        Ten positions from everything here, when you don't want to pick.
      </TrainCard>
    );
  }
  return (
    <Panel tone="primary" className="gap-3.5">
      <View className="flex-row justify-between">
        {themes.map((t) => (
          <MiniBoard key={t} {...themePosition(t, practice[t]?.solved)!} size={WORKOUT_BOARD} />
        ))}
      </View>
      <View className="gap-0.5">
        <Text className="text-[22px] font-black tracking-tight">Mixed workout</Text>
        <Text className="text-[15px] leading-5 text-foreground/70">Ten positions: puzzles, your own mistakes and your openings.</Text>
      </View>
      <Button onPress={() => router.push('/workout')}>
        <Text>Start</Text>
      </Button>
    </Panel>
  );
}
// Three across the card: the screen less its margins, the card's padding and the gaps.
const WORKOUT_BOARD = Math.floor((Math.min(Dimensions.get('window').width, 500) - 32 - 32 - 20) / 3);

/** Two moves from a real game: which one is safe? */
function BlunderCheckCard() {
  return (
    <TrainCard
      position={conceptPosition(getConcept('blunder-check')) ?? themePosition('hanging-piece' as Theme)!}
      title="Blunder check"
      onPress={() => router.push('/blunder-check')}>
      Two moves, and one of them loses something. Pick the safe one.
    </TrainCard>
  );
}

function DeckCard({ hideEmpty }: { hideEmpty?: boolean }) {
  const deck = useDeck();
  const now = Date.now();
  const { due, upcoming, next } = deckStatus(deck, now);
  if (deck.length === 0) {
    if (hideEmpty) return null;
    return (
      <Panel className="gap-0.5">
        <Text className="text-[17px] font-black">Your mistakes</Text>
        <Text className="text-[13px] leading-[18px] text-muted-foreground">The mistakes you replay in a review come back here, spaced out so they stick.</Text>
      </Panel>
    );
  }
  const first = (due[0] ?? upcoming[0]).puzzle;
  return (
    <TrainCard
      position={{ fen: first.fen, flipped: first.fen.split(' ')[1] === 'b' }}
      accent={due.length ? 'Due now' : undefined}
      title={due.length ? `${plural(due.length, 'mistake')} to replay` : 'Your mistakes'}
      onPress={() => router.push(due.length ? '/review' : '/review?early=1')}>
      {due.length
        ? 'From your own games, at the moment they went wrong.'
        : `Back ${whenDue(next!, now)}. Tap to replay ${upcoming.length === 1 ? 'it' : 'them'} early.`}
    </TrainCard>
  );
}

function Themes() {
  const practice = usePractice();
  return (
    <View className="gap-2">
      <Section title="Puzzles by theme">
        {THEME_LIST.map((t, i) => {
          const done = practice[t]?.solved.length ?? 0;
          return (
            <Row
              key={t}
              first={!i}
              title={THEMES[t].topic}
              position={themePosition(t, practice[t]?.solved)}
              aside={done ? `${done} of ${THEME_SIZE}` : undefined}
              body={done ? undefined : `${THEME_SIZE} puzzles`}
              done={done >= THEME_SIZE}
              progress={done / THEME_SIZE}
              onPress={() => router.push(`/practice/${t}`)}
            />
          );
        })}
      </Section>
      <Text className="px-1 text-xs text-muted-foreground">Easiest first. Puzzles from the Lichess puzzle database (CC0).</Text>
    </View>
  );
}

function StartHereCard() {
  const path = usePath();
  if (path.finished)
    return (
      <Button variant="outline" onPress={() => router.push('/basics')}>
        <Text>Start here · all {path.total} steps done ✓</Text>
      </Button>
    );
  return (
    <View className="gap-2">
      <NextStepCard />
      <Button variant="ghost" size="sm" onPress={() => router.push('/basics')}>
        <Text className="text-muted-foreground">See the whole path ›</Text>
      </Button>
    </View>
  );
}

function EasyPuzzles() {
  const basics = useBasics();
  return (
    <Section title="Easy puzzles">
      {EASY_LIST.map((s, i) => {
        const total = easyPuzzles(s).length;
        const done = basics.puzzles[s]?.solved.length ?? 0;
        return (
          <Row
            key={s}
            first={!i}
            title={EASY_SETS[s].title}
            position={easyPosition(s, basics.puzzles[s]?.solved)}
            aside={done ? `${done} of ${total}` : undefined}
            body={done ? undefined : `${total} puzzles`}
            done={done >= total}
            progress={done / total}
            onPress={() => router.push(`/easy/${s}`)}
          />
        );
      })}
    </Section>
  );
}

function BasicMates() {
  const stats = useEndgames();
  return (
    <Section title="Basic checkmates">
      {BASIC_MATES.map((id, i) => {
        const e = getEndgame(id)!;
        return (
          <Row
            key={id}
            first={!i}
            title={e.title}
            body={e.summary}
            position={endgamePosition(e)}
            done={!!stats[id]?.doneAt}
            onPress={() => router.push(`/endgames/${id}`)}
          />
        );
      })}
    </Section>
  );
}

/** The opening move that costs you most, else what there is to practise. A beginner sees it only when there's one to fix. */
function YourOpenings({ fixOnly }: { fixOnly?: boolean }) {
  const { view, status } = useLines();
  const due = useDueLines().length;
  const top = view?.mistakes[0];
  if (fixOnly && !top) return null;
  return (
    <TrainCard
      position={(top && spotPosition(top.spot)) ?? openingPosition('italian')!}
      accent={top ? 'Costs you most' : undefined}
      title={top ? habitTitle(top, fixOnly) : due ? `${plural(due, 'opening position')} to practise` : 'Your openings'}
      onPress={() => router.push('/lines')}>
      {top
        ? `In ${top.move.games} of ${plural(top.spot.games, 'game')} that got there. There’s a better move.`
        : status.reading || status.checking
          ? 'Looking at the moves you repeat…'
          : 'What you play, what they answer, and where it goes wrong.'}
    </TrainCard>
  );
}

type LibraryItem = 'endgames' | 'traps' | 'concepts' | 'lines' | 'openings' | 'basics';

function Library({ order }: { order: LibraryItem[] }) {
  const traps = useTraps();
  const endgames = useEndgames();
  const trapsFound = TRAPS.filter((t) => traps[t.id]?.found).length;
  const endgamesDone = ENDGAMES.filter((e) => endgames[e.id]?.doneAt).length;
  const items: Record<LibraryItem, { title: string; detail: string; href: Href; piece: PieceCode; color: string }> = {
    endgames: { title: 'Endgames', detail: `${endgamesDone} of ${ENDGAMES.length} won`, href: '/endgames', piece: 'wk', color: '#8b5cf6' },
    traps: { title: 'Traps', detail: `${trapsFound} of ${TRAPS.length} punished`, href: '/traps', piece: 'bq', color: '#ff4d57' },
    concepts: { title: 'Concepts', detail: `${CONCEPTS.length} ideas`, href: '/concepts', piece: 'wb', color: '#5b8cff' },
    lines: { title: 'Your openings', detail: 'From your own games', href: '/lines', piece: 'wr', color: '#2ed17a' },
    openings: { title: 'Openings', detail: 'Lessons, move by move', href: '/openings', piece: 'wp', color: '#c9a66b' },
    basics: { title: 'Start here', detail: 'Back to basics', href: '/basics', piece: 'wn', color: '#2dd4bf' },
  };
  // Two tiles a row.
  const rows: LibraryItem[][] = [];
  for (let i = 0; i < order.length; i += 2) rows.push(order.slice(i, i + 2));
  return (
    <View className="gap-3">
      <SectionTitle>Schools</SectionTitle>
      {rows.map((row) => (
        <View key={row.join()} className="flex-row gap-3">
          {row.map((k) => {
            const it = items[k];
            return <Tile key={k} title={it.title} detail={it.detail} color={it.color} piece={it.piece} onPress={() => router.push(it.href)} />;
          })}
          {row.length === 1 && <View className="flex-1" />}
        </View>
      ))}
    </View>
  );
}
