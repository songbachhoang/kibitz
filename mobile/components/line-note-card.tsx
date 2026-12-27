import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { asLineGame, useLines } from '@/lib/lines';
import type { Replay } from '@/lib/replay';
import { sanWords } from '@lib/levels';
import { lineNote, nth } from '@lib/lines';
import { moveLabel } from '@lib/opening-trainer';
import { router } from 'expo-router';
import * as React from 'react';

// In a review, at most one thing about the opening, measured against what you usually play: the mistake
// you keep making, or the line you left. What cost you goes at the top; a line left without harm goes
// `below` the moments, as it isn't why the game went as it did. Nothing when there's nothing to say.

export function LineNoteCard({ replay: { game, review, beginner }, below = false }: { replay: Replay; below?: boolean }) {
  const { view } = useLines();
  const note = React.useMemo(() => {
    const line = view && asLineGame(game);
    return line && lineNote(line, view.games, view.evals, view.picks, (ply) => review.moves[ply]?.loss);
  }, [view, game, review]);
  if (!note) return null;
  const fine = note.kind === 'left' && note.fine;
  if (fine !== below || (fine && beginner)) return null;
  const name = (san: string) => (beginner ? sanWords(san) : moveLabel(note.ply, san));
  const picked = !!view?.picks[note.key];

  if (note.kind === 'again')
    return (
      <Card className="gap-2 border-2 border-destructive/50 px-4 py-4">
        <Text className="text-lg font-black">The same opening move again</Text>
        <Text className="leading-6">
          That was {name(note.played)} for the {nth(note.count)} time. {picked ? `You chose ${name(note.better)} instead.` : `${upper(name(note.better))} is better.`}
        </Text>
        <Button size="sm" className="mt-1" onPress={() => router.push(`/lines/fix/${note.key}`)}>
          <Text>{picked ? 'See why' : 'Fix it'}</Text>
        </Button>
      </Card>
    );
  const line = note.picked ? `You chose ${name(note.usual)} here.` : `You play ${name(note.usual)} here in ${note.times} of ${note.of} games.`;
  return (
    <Card className="gap-1 px-4 py-4">
      <Text className="font-black">{note.fine ? 'You left your line, and it was fine' : 'You left your line, and it cost you'}</Text>
      <Text className="leading-6 text-muted-foreground">
        {line} This time it was {name(note.played)}
        {note.fine ? ', which is just as good.' : '.'}
      </Text>
    </Card>
  );
}

const upper = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
