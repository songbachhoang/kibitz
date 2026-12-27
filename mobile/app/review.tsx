import { GradeBadge } from '@/components/game-ui';
import { PlayItOut } from '@/components/play-it-out';
import { OUTCOME, PuzzleBoard } from '@/components/puzzle-board';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { getDeck, setDeck } from '@/lib/store';
import { deckStatus, schedule, whenDue, type Card as DeckCard, type Grade } from '@lib/srs';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { Platform, ScrollView, useWindowDimensions, View } from 'react-native';

// A review session over the turning points that are due (or, "early", the next ones coming up).
// The queue is fixed when the session starts, so rescheduling a card doesn't reshuffle it.
const SERIF = { fontFamily: Platform.select({ ios: 'Georgia', default: 'serif' }) };

export default function ReviewScreen() {
  const { early } = useLocalSearchParams<{ early?: string }>();
  const { width } = useWindowDimensions();
  const boardSize = Math.floor((width - 32) / 8) * 8;
  const [queue] = React.useState<DeckCard[]>(() => {
    const { due, upcoming } = deckStatus(getDeck(), Date.now());
    return early ? upcoming.slice(0, 10) : due;
  });
  const [i, setI] = React.useState(0);
  const [results, setResults] = React.useState<Record<string, Grade>>({});
  const scroll = React.useRef<ScrollView>(null);
  React.useEffect(() => scroll.current?.scrollTo({ y: 0, animated: false }), [i]);

  const card = queue[i];
  const outcome = card ? results[card.id] : undefined;

  function done(o: Grade) {
    setResults((r) => ({ ...r, [card.id]: o }));
    const now = Date.now();
    setDeck(getDeck().map((c) => (c.id === card.id ? schedule(c, o, now) : c)));
  }

  if (!card) {
    const graded = Object.values(results);
    const firstTry = graded.filter((r) => r === 'first-try').length;
    const missed = graded.length - firstTry;
    const skipped = queue.length - graded.length;
    const summary = [
      `${firstTry} of ${queue.length} found first try${firstTry ? ': those come back later' : ''}.`,
      missed ? `${missed} ${missed === 1 ? 'comes' : 'come'} back tomorrow.` : '',
      skipped ? `${skipped} skipped, still waiting.` : '',
    ]
      .filter(Boolean)
      .join(' ');
    const next = deckStatus(getDeck(), Date.now()).next;
    return (
      <View className="flex-1 gap-4 p-6 pt-12">
        <Stack.Screen options={{ title: 'Review' }} />
        <Text className="text-2xl font-black tracking-tight">{queue.length ? 'Review done' : 'Nothing to review'}</Text>
        {queue.length > 0 && <Text className="text-muted-foreground">{summary}</Text>}
        {next && <Text className="text-muted-foreground">Next review {whenDue(next, Date.now())}.</Text>}
        <Button onPress={() => router.back()}>
          <Text>Done</Text>
        </Button>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Review' }} />
      <ScrollView ref={scroll} contentContainerClassName="gap-4 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <View className="gap-2">
          <Text className="text-xs text-muted-foreground">
            {i + 1} of {queue.length}
          </Text>
          <Progress value={((i + 1) / queue.length) * 100} />
        </View>
        <View className="gap-1">
          <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">{card.game}</Text>
          <Text className="text-2xl font-black tracking-tight">You played {card.label} here</Text>
          <Text className="text-sm text-muted-foreground">
            {card.puzzle.fen.split(' ')[1] === 'w' ? 'White' : 'Black'} to move.{' '}
            {card.id.startsWith('line:') ? 'Play the move you go for here.' : card.kind === 'opening' ? 'Play the book move.' : 'Find the better move.'}
          </Text>
        </View>

        <PuzzleBoard key={card.id} puzzle={card.puzzle} size={boardSize} outcome={outcome} onDone={done} />

        {outcome && (
          <Card className="gap-2 py-4">
            <CardHeader className="px-4">
              <View className="flex-row items-center justify-between">
                <CardTitle>{outcome === 'first-try' ? 'Got it' : 'Again tomorrow'}</CardTitle>
                <GradeBadge grade={outcome}>{OUTCOME[outcome]}</GradeBadge>
              </View>
            </CardHeader>
            {card.note && (
              <CardContent className="px-4">
                <Text style={SERIF} className="text-base leading-6">{card.note}</Text>
              </CardContent>
            )}
          </Card>
        )}

        {outcome && <PlayItOut start={card.puzzle.fen} from={{ title: 'From your review', plan: card.note }} />}

        <Button variant={outcome ? 'default' : 'outline'} onPress={() => setI((n) => n + 1)}>
          <Text>{outcome ? 'Next' : 'Skip'}</Text>
        </Button>
      </ScrollView>
    </>
  );
}
