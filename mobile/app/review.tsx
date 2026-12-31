import { useLevel } from '@/lib/level';
import { PlayItOut } from '@/components/play-it-out';
import { PuzzleStage } from '@/components/puzzle-stage';
import { ResultSheet, RunEnd, Stage, StageEmpty } from '@/components/stage';
import { getDeck, setDeck } from '@/lib/store';
import { cardAsk, deckStatus, schedule, whenDue, type Card as DeckCard, type Grade } from '@lib/srs';
import { useLocalSearchParams } from 'expo-router';
import * as React from 'react';

// A review session over the turning points that are due (or, "early", the next ones coming up).
// The queue is fixed when the session starts, so rescheduling a card doesn't reshuffle it.

export default function ReviewScreen() {
  const { early } = useLocalSearchParams<{ early?: string }>();
  const [queue] = React.useState<DeckCard[]>(() => {
    const { due, upcoming } = deckStatus(getDeck(), Date.now());
    return early ? upcoming.slice(0, 10) : due;
  });
  const beginner = useLevel() === 'beginner';
  const [i, setI] = React.useState(0);
  const [results, setResults] = React.useState<Record<string, Grade>>({});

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
      firstTry ? 'The ones you knew come back later, so they stick.' : '',
      missed ? `${missed} ${missed === 1 ? 'comes' : 'come'} back tomorrow.` : '',
      skipped ? `${skipped} skipped, still waiting.` : '',
    ]
      .filter(Boolean)
      .join(' ');
    const next = deckStatus(getDeck(), Date.now()).next;
    if (!queue.length) return <StageEmpty>{`Nothing to replay now.${next ? ` The next one is back ${whenDue(next, Date.now())}.` : ''}`}</StageEmpty>;
    return <RunEnd right={firstTry} total={queue.length} title={`${firstTry} of ${queue.length} first try`} body={summary} />;
  }

  const ask = cardAsk(card, beginner);
  return (
    <Stage done={i + (outcome ? 1 : 0)} total={queue.length} count={`${i + 1}/${queue.length}`}>
      <PuzzleStage
        key={card.id}
        still={!i}
        puzzle={card.puzzle}
        eyebrow={card.id.startsWith('line:') ? 'Your openings' : card.game}
        title={ask.title}
        ask={ask.task}
        outcome={outcome}
        onDone={done}
        onSkip={() => setI((n) => n + 1)}
        sheet={
          outcome && (
            <ResultSheet
              grade={outcome}
              title={outcome === 'first-try' ? 'You’ve got it now' : outcome === 'solved' ? 'Found it. Again tomorrow' : 'Again tomorrow'}
              note={card.note}
              next={i === queue.length - 1 ? 'Finish' : 'Next'}
              onNext={() => setI((n) => n + 1)}
              extra={<PlayItOut start={card.puzzle.fen} from={{ title: 'From your review', plan: card.note }} />}
            />
          )
        }
      />
    </Stage>
  );
}
