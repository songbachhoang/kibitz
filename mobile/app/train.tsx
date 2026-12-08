import { NextStepCard } from '@/components/start-here';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { usePath } from '@/lib/basics-progress';
import { APP_NAME } from '@/lib/brand';
import { useLevel } from '@/lib/level';
import { useBasics, useDeck, useEndgames, useGames, usePractice, useTraps } from '@/lib/store';
import { CONCEPTS, conceptFor } from '@lib/concepts';
import { EASY_SETS, type EasySet } from '@lib/easy-sets';
import { ENDGAMES } from '@lib/endgames';
import { THEMES } from '@lib/lesson';
import type { Level } from '@lib/levels';
import { yourExits } from '@lib/opening-trainer';
import { findPattern } from '@lib/pattern';
import { LICHESS_THEMES } from '@lib/practice';
import type { Theme } from '@lib/positional';
import { puzzlesFor } from '@lib/puzzle-bank';
import { deckStatus, whenDue } from '@lib/srs';
import { TRAPS } from '@lib/traps';
import { router, Stack, type Href } from 'expo-router';
import * as React from 'react';
import { Pressable, ScrollView, View } from 'react-native';

// Everything that comes after the lessons, in the order your level needs it. Just starting: the
// Start here path, easy puzzles and the basic mates first, every other school folded below. Improving:
// your pattern, your turning points, puzzles by theme. Club: openings and endgames come up front.
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[xs.length >> 1] ?? 0;
// Practice themes easiest first, by the median rating of their bundled puzzles.
const THEME_LIST = (Object.keys(LICHESS_THEMES) as Theme[])
  .map((t) => ({ t, r: median(puzzlesFor(t).map((p) => p.rating ?? 0)) }))
  .sort((a, b) => a.r - b.r)
  .map((x) => x.t);
const EASY_LIST = Object.keys(EASY_SETS) as EasySet[];
const BASIC_MATES = ['queen-mate', 'rook-mate'];

export default function TrainScreen() {
  const level = useLevel();
  const [more, setMore] = React.useState(false);
  const sections: Record<Level, React.ReactNode[]> = {
    beginner: [<StartHereCard key="path" />, <DeckCard key="deck" hideEmpty />, <EasyPuzzles key="easy" />, <BasicMates key="mates" />],
    improving: [<PatternCard key="pattern" />, <DeckCard key="deck" />, <Themes key="themes" />, <Library key="lib" order={['endgames', 'traps', 'concepts', 'drill', 'openings', 'basics']} />],
    club: [<PatternCard key="pattern" />, <DeckCard key="deck" />, <OpeningTrainer key="openings" />, <Library key="lib" order={['endgames', 'openings', 'traps', 'concepts', 'basics']} />, <Themes key="themes" />],
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Training' }} />
      <ScrollView contentContainerClassName="gap-4 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        {sections[level]}
        {level === 'beginner' &&
          (more ? (
            <>
              <Text className="mt-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">When you're ready</Text>
              <PatternCard />
              <Themes />
              <Library order={['endgames', 'traps', 'concepts', 'drill', 'openings']} />
            </>
          ) : (
            <Button variant="outline" onPress={() => setMore(true)}>
              <Text>When you're ready: every other school ›</Text>
            </Button>
          ))}
        <Button variant="ghost" onPress={() => router.push('/about')}>
          <Text>About {APP_NAME}</Text>
        </Button>
      </ScrollView>
    </>
  );
}

const Label = ({ children }: { children: React.ReactNode }) => (
  <Text className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{children}</Text>
);

function PatternCard() {
  const pattern = findPattern(useGames());
  return (
    <Card className="gap-3 py-4">
      <CardHeader className="px-4">
        <Label>Your pattern</Label>
        {!pattern.ready ? (
          <CardDescription>
            Make lessons from {plural(pattern.need, 'more game')} to see what keeps costing you. One bad game isn't a pattern.
          </CardDescription>
        ) : pattern.theme ? (
          <>
            <CardTitle>{THEMES[pattern.theme].noun}</CardTitle>
            <CardDescription>
              Cost you in {pattern.games} of your last {pattern.of} games ({plural(pattern.slips, 'slip')}).
            </CardDescription>
          </>
        ) : (
          <CardDescription>Nothing repeats across your last {pattern.of} games. Keep going.</CardDescription>
        )}
      </CardHeader>
      {pattern.ready && pattern.theme && (
        <CardContent className="gap-2 px-4">
          <Text className="text-sm">{THEMES[pattern.theme].principle}</Text>
          <View className="flex-row gap-2">
            <Button variant="outline" size="sm" className="flex-1" onPress={() => router.push(`/concepts/${conceptFor(pattern.theme!).id}`)}>
              <Text>Read</Text>
            </Button>
            <Button size="sm" className="flex-1" onPress={() => router.push(`/practice/${pattern.theme}`)}>
              <Text>Practise</Text>
            </Button>
          </View>
        </CardContent>
      )}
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
            ? 'The moments you replay in a lesson come back here, spaced out so they stick.'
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
        {THEME_LIST.map((t, i) => {
          const done = practice[t]?.solved.length ?? 0;
          return (
            <Pressable key={t} onPress={() => router.push(`/practice/${t}`)} className={`gap-1.5 px-4 py-3 active:bg-secondary ${i ? 'border-t border-border' : ''}`}>
              <View className="flex-row justify-between">
                <Text className="font-medium">{THEMES[t].topic}</Text>
                <Text className="text-sm tabular-nums text-muted-foreground">{done}/40</Text>
              </View>
              {done > 0 && <Progress value={(done / 40) * 100} className="h-1" />}
            </Pressable>
          );
        })}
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
        {EASY_LIST.map((s, i) => {
          const done = basics.puzzles[s]?.solved.length ?? 0;
          return (
            <Pressable key={s} onPress={() => router.push(`/easy/${s}`)} className={`gap-1.5 px-4 py-3 active:bg-secondary ${i ? 'border-t border-border' : ''}`}>
              <View className="flex-row justify-between">
                <Text className="font-medium">{EASY_SETS[s].title}</Text>
                <Text className="text-sm tabular-nums text-muted-foreground">{done}/40</Text>
              </View>
              {done > 0 && <Progress value={(done / 40) * 100} className="h-1" />}
            </Pressable>
          );
        })}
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
            <Pressable key={id} onPress={() => router.push(`/endgames/${id}`)} className={`flex-row justify-between gap-3 px-4 py-3 active:bg-secondary ${i ? 'border-t border-border' : ''}`}>
              <Text className="flex-1 font-medium">{e.title}</Text>
              <Text className="text-sm text-muted-foreground">{stats[id]?.doneAt ? 'Won ✓' : 'Win'}</Text>
            </Pressable>
          );
        })}
      </Card>
    </View>
  );
}

function OpeningTrainer() {
  const games = useGames();
  const exits = React.useMemo(() => yourExits(games), [games]);
  const yours = exits.counts.yours;
  return (
    <Pressable onPress={() => router.push('/drill')} accessibilityRole="button">
      <Card className={`gap-1 px-4 py-4 ${yours ? 'border-primary' : ''}`}>
        <Label>Opening trainer</Label>
        <CardTitle>{yours ? `You left the book in ${yours} of ${plural(exits.games, 'game')}` : 'Drill your openings'}</CardTitle>
        <CardDescription>
          {yours ? 'Find the book move where you left it, then drill the line.' : 'Play each line from memory while the board answers.'}
        </CardDescription>
      </Card>
    </Pressable>
  );
}

type LibraryItem = 'endgames' | 'traps' | 'concepts' | 'drill' | 'openings' | 'basics';

function Library({ order }: { order: LibraryItem[] }) {
  const traps = useTraps();
  const endgames = useEndgames();
  const trapsFound = TRAPS.filter((t) => traps[t.id]?.found).length;
  const endgamesDone = ENDGAMES.filter((e) => endgames[e.id]?.doneAt).length;
  const items: Record<LibraryItem, { label: string; href: Href }> = {
    endgames: { label: `Endgame school · ${endgamesDone}/${ENDGAMES.length}`, href: '/endgames' },
    traps: { label: `Trap school · ${trapsFound}/${TRAPS.length} punished`, href: '/traps' },
    concepts: { label: `Concept library · ${CONCEPTS.length} ideas`, href: '/concepts' },
    drill: { label: 'Opening trainer', href: '/drill' },
    openings: { label: 'Openings and pawn structures', href: '/openings' },
    basics: { label: 'Back to basics: Start here', href: '/basics' },
  };
  return (
    <View className="gap-2">
      {order.map((k) => (
        <Button key={k} variant="outline" onPress={() => router.push(items[k].href)}>
          <Text>{items[k].label}</Text>
        </Button>
      ))}
    </View>
  );
}
