import { LEVEL_COLORS, LevelRow, ScreenHeader, SectionTitle, StreakPill, Tile } from '@/components/game-ui';
import { PatternCard } from '@/components/pattern-card';
import { NextStepCard } from '@/components/start-here';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { usePath } from '@/lib/basics-progress';
import { useLevel } from '@/lib/level';
import { useDueLines, useLines, useLinesWork } from '@/lib/lines';
import { BASIC_MATES, EASY_LIST, THEME_LIST } from '@/lib/lists';
import { cn } from '@/lib/utils';
import { useBasics, useDeck, useEndgames, usePractice, useTraps } from '@/lib/store';
import { CONCEPTS } from '@lib/concepts';
import { EASY_SETS } from '@lib/easy-sets';
import { ENDGAMES } from '@lib/endgames';
import { THEMES } from '@lib/lesson';
import type { Level } from '@lib/levels';
import { habitTitle } from '@lib/line-notes';
import { deckStatus, whenDue } from '@lib/srs';
import { TRAPS } from '@lib/traps';
import { router, type Href } from 'expo-router';
import { Bomb, BookOpen, Crown, GraduationCap, Lightbulb, Repeat } from 'lucide-react-native';
import * as React from 'react';
import { Pressable, ScrollView, View } from 'react-native';

// Everything that comes after the lessons, in the order your level needs it. Just starting: the
// Start here path, easy puzzles and the basic mates first, every other school folded below. Improving:
// your pattern, your turning points, puzzles by theme. Club: openings and endgames come up front.
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export default function TrainScreen() {
  useLinesWork(1000);
  const level = useLevel();
  const [more, setMore] = React.useState(false);
  const sections: Record<Level, React.ReactNode[]> = {
    beginner: [<StartHereCard key="path" />, <WorkoutCard key="workout" />, <DeckCard key="deck" hideEmpty />, <YourOpenings key="openings" fixOnly />, <EasyPuzzles key="easy" />, <BlunderCheckCard key="check" />, <BasicMates key="mates" />],
    improving: [<WorkoutCard key="workout" />, <BlunderCheckCard key="check" />, <PatternCard key="pattern" />, <DeckCard key="deck" />, <Themes key="themes" />, <Library key="lib" order={['lines', 'openings', 'endgames', 'traps', 'concepts', 'basics']} />],
    club: [<WorkoutCard key="workout" />, <PatternCard key="pattern" />, <DeckCard key="deck" />, <YourOpenings key="openings" />, <BlunderCheckCard key="check" />, <Library key="lib" order={['openings', 'endgames', 'traps', 'concepts', 'basics']} />, <Themes key="themes" />] };

  return (
    <>
      <ScrollView contentContainerClassName="gap-4 px-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <ScreenHeader title="Train" right={<StreakPill onPress={() => router.push('/you')} />} />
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

const Label = ({ children }: { children: React.ReactNode }) => <SectionTitle className="mt-0">{children}</SectionTitle>;

/** Ten positions from everything there is, for when you don't want to pick. */
function WorkoutCard() {
  return (
    <Card className="gap-3 px-4 py-4">
      <View className="gap-1">
        <CardTitle>Mixed workout</CardTitle>
        <CardDescription>Ten positions: puzzles, your own mistakes and your openings, all mixed.</CardDescription>
      </View>
      <Button onPress={() => router.push('/workout')}>
        <Text>Start</Text>
      </Button>
    </Card>
  );
}

/** Two moves from a real game: which one is safe? */
function BlunderCheckCard() {
  return (
    <Card className="gap-3 px-4 py-4">
      <View className="gap-1">
        <CardTitle>Blunder check</CardTitle>
        <CardDescription>Two moves, and one of them loses something. Pick the safe one. Ten positions, your own games first.</CardDescription>
      </View>
      <Button variant="secondary" onPress={() => router.push('/blunder-check')}>
        <Text>Start</Text>
      </Button>
    </Card>
  );
}

function DeckCard({ hideEmpty }: { hideEmpty?: boolean }) {
  const deck = useDeck();
  const now = Date.now();
  const { due, upcoming, next } = deckStatus(deck, now);
  if (hideEmpty && deck.length === 0) return null;
  return (
    <Card className="gap-3 py-4">
      <CardHeader className="px-4">
        <Label>Your turning points</Label>
        <CardTitle>{due.length ? `${plural(due.length, 'position')} to review` : 'Nothing to review today'}</CardTitle>
        <CardDescription>
          {deck.length === 0
            ? 'The mistakes you replay in a review come back here, spaced out so they stick.'
            : due.length
              ? 'Positions from your own games, at the moment they went wrong.'
              : `Next review ${whenDue(next!, now)} (${plural(upcoming.filter((c) => c.due === next).length, 'position')}).`}
        </CardDescription>
      </CardHeader>
      {deck.length > 0 && (
        <CardContent className="px-4">
          {due.length ? (
            <Button onPress={() => router.push('/review')}>
              <Text>Start review</Text>
            </Button>
          ) : (
            <Button variant="outline" onPress={() => router.push('/review?early=1')}>
              <Text>Review early</Text>
            </Button>
          )}
        </CardContent>
      )}
    </Card>
  );
}

function Themes() {
  const practice = usePractice();
  return (
    <View className="gap-2">
      <Label>Practise by theme · easiest first</Label>
      <Card className="gap-0 py-1">
        {THEME_LIST.map((t, i) => (
          <LevelRow
            key={t}
            first={!i}
            title={THEMES[t].topic}
            done={practice[t]?.solved.length ?? 0}
            total={40}
            color={LEVEL_COLORS[i % LEVEL_COLORS.length]}
            glyph={String(i + 1)}
            onPress={() => router.push(`/practice/${t}`)}
          />
        ))}
      </Card>
      <Text className="text-xs text-muted-foreground">Practice puzzles from the Lichess puzzle database (CC0).</Text>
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
    <View className="gap-2">
      <Label>Easy puzzles</Label>
      <Card className="gap-0 py-1">
        {EASY_LIST.map((s, i) => (
          <LevelRow
            key={s}
            first={!i}
            title={EASY_SETS[s].title}
            done={basics.puzzles[s]?.solved.length ?? 0}
            total={40}
            color={LEVEL_COLORS[i % LEVEL_COLORS.length]}
            glyph={String(i + 1)}
            onPress={() => router.push(`/easy/${s}`)}
          />
        ))}
      </Card>
    </View>
  );
}

function BasicMates() {
  const stats = useEndgames();
  return (
    <View className="gap-2">
      <Label>Basic checkmates</Label>
      <Card className="gap-0 py-1">
        {BASIC_MATES.map((id, i) => {
          const e = ENDGAMES.find((x) => x.id === id)!;
          return (
            <LevelRow
              key={id}
              first={!i}
              title={e.title}
              done={stats[id]?.doneAt ? 1 : 0}
              total={1}
              color={LEVEL_COLORS[(i + 3) % LEVEL_COLORS.length]}
              glyph="♚"
              onPress={() => router.push(`/endgames/${id}`)}
            />
          );
        })}
      </Card>
    </View>
  );
}

/** The opening move that costs you most, else what there is to practise. A beginner sees it only when there's one to fix. */
function YourOpenings({ fixOnly }: { fixOnly?: boolean }) {
  const { view, status } = useLines();
  const due = useDueLines().length;
  const top = view?.mistakes[0];
  if (fixOnly && !top) return null;
  return (
    <Pressable onPress={() => router.push('/lines')} accessibilityRole="button">
      <Card className={cn('gap-1 px-4 py-4', top && 'border-primary')}>
        <Label>Your openings</Label>
        <CardTitle>{top ? habitTitle(top, fixOnly) : due ? `${plural(due, 'position')} to practise` : 'Your openings, from your games'}</CardTitle>
        <CardDescription>
          {top
            ? `In ${top.move.games} of ${plural(top.spot.games, 'game')} that got there. There’s a better move.`
            : status.reading || status.checking
              ? 'Looking at the moves you repeat…'
              : 'What you play, what they answer, and where it goes wrong.'}
        </CardDescription>
      </Card>
    </Pressable>
  );
}

type LibraryItem = 'endgames' | 'traps' | 'concepts' | 'lines' | 'openings' | 'basics';

function Library({ order }: { order: LibraryItem[] }) {
  const traps = useTraps();
  const endgames = useEndgames();
  const trapsFound = TRAPS.filter((t) => traps[t.id]?.found).length;
  const endgamesDone = ENDGAMES.filter((e) => endgames[e.id]?.doneAt).length;
  const items: Record<LibraryItem, { title: string; detail: string; href: Href; icon: typeof Crown; color: string }> = {
    endgames: { title: 'Endgames', detail: `${endgamesDone} of ${ENDGAMES.length} won`, href: '/endgames', icon: Crown, color: '#8b5cf6' },
    traps: { title: 'Traps', detail: `${trapsFound} of ${TRAPS.length} punished`, href: '/traps', icon: Bomb, color: '#ff4d57' },
    concepts: { title: 'Concepts', detail: `${CONCEPTS.length} ideas`, href: '/concepts', icon: Lightbulb, color: '#5b8cff' },
    lines: { title: 'Your openings', detail: 'From your own games', href: '/lines', icon: Repeat, color: '#2ed17a' },
    openings: { title: 'Openings', detail: 'Lessons, move by move', href: '/openings', icon: BookOpen, color: '#c9a66b' },
    basics: { title: 'Start here', detail: 'Back to basics', href: '/basics', icon: GraduationCap, color: '#2dd4bf' } };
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
            return <Tile key={k} title={it.title} detail={it.detail} color={it.color} icon={<it.icon size={22} color="#0b1020" />} onPress={() => router.push(it.href)} />;
          })}
          {row.length === 1 && <View className="flex-1" />}
        </View>
      ))}
    </View>
  );
}
