import { SectionTitle } from '@/components/game-ui';
import { COLOR, FixCard, LinesProgress, LinkRow, plural, Tag } from '@/components/line-ui';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Row } from '@/components/list';
import { Segmented } from '@/components/segmented';
import { Text } from '@/components/ui/text';
import { useLevel } from '@/lib/level';
import { useDueLines, useHasLines, useLines, useLinesWork, type LinesView } from '@/lib/lines';
import { sanWords } from '@lib/levels';
import { ENOUGH, lineRows, pathText, SESSION, type LineRow } from '@lib/lines';
import { moveLabel } from '@lib/opening-trainer';
import type { Side } from '@lib/types';
import { Chess } from 'chess.js';
import { router, Stack } from 'expo-router';
import * as React from 'react';
import { ScrollView } from 'react-native';

// Your openings, from your own games: the one move to fix, what you play against each first move, and
// where you have no set answer. A player just starting sees the fix alone until there's none left.

export default function LinesScreen() {
  const level = useLevel();
  const beginner = level === 'beginner';
  const { view, status } = useLines();
  const again = useLinesWork();
  const has = useHasLines();
  const enough = (view?.games.length ?? 0) >= ENOUGH;
  return (
    <>
      <Stack.Screen options={{ title: 'Your openings' }} />
      <ScrollView contentContainerClassName="gap-4 px-4 pb-12 pt-2" contentInsetAdjustmentBehavior="automatic">
        {!has ? <NoGames /> : <LinesProgress status={status} onRetry={again} />}
        {view && enough ? (
          <Openings view={view} beginner={beginner} busy={!!status.checking} />
        ) : view && has && !status.reading && !status.error ? (
          <Card className="gap-1.5 px-4 py-4">
            <Text className="text-lg font-black">A few more games first</Text>
            <Text className="leading-6 text-muted-foreground">
              {view.games.length ? `You’ve played ${plural(view.games.length, 'game')}` : 'No games'} in the last three months. With {ENOUGH} there’s enough to
              see what you usually play.
            </Text>
          </Card>
        ) : null}
        <SectionTitle>Learn more lines</SectionTitle>
        <Card className="gap-0 py-0">
          <LinkRow first title="Opening lessons" detail="Move by move, and what to do after each reply" onPress={() => router.push('/openings')} />
          <LinkRow title="Long lines to drill" detail="Play an opening’s main lines from memory" onPress={() => router.push('/drill')} />
        </Card>
      </ScrollView>
    </>
  );
}

function NoGames() {
  return (
    <Card className="gap-3 px-4 py-4">
      <Text className="text-xl font-black">Your openings come from your games</Text>
      <Text className="leading-6 text-muted-foreground">
        Add your Chess.com or Lichess username. Matewise reads your last three months and shows the opening move that costs you most.
      </Text>
      <Button onPress={() => router.push('/settings')}>
        <Text>Add your username</Text>
      </Button>
    </Card>
  );
}

function Openings({ view, beginner, busy }: { view: LinesView; beginner: boolean; busy: boolean }) {
  const { mistakes, open, games } = view;
  const due = useDueLines();
  const top = mistakes[0];
  const most: Side = games.filter((g) => g.side === 'w').length * 2 >= games.length ? 'w' : 'b';
  const [picked, setPicked] = React.useState<Side>();
  const side = picked ?? top?.spot.side ?? most;
  const practise = due.length > 0 && (
    <Button variant={top ? 'secondary' : 'default'} onPress={() => router.push('/lines/practice')}>
      <Text>Practise {plural(Math.min(due.length, SESSION), 'position')}</Text>
    </Button>
  );

  if (beginner && top)
    return (
      <>
        <FixCard mistake={top} beginner />
        {practise}
      </>
    );
  const fix = mistakes.filter((m) => m.spot.side === side);
  const rows = lineRows(games, side);
  const gaps = open.filter((o) => o.spot.side === side).slice(0, 3);
  const chosen = Object.entries(view.picks)
    .filter(([, p]) => (p.path.length % 2 ? 'b' : 'w') === side)
    .sort((a, b) => b[1].at - a[1].at);
  const kept = chosen.filter(([, p]) => p.kept).length;
  return (
    <>
      <Segmented options={SIDES} value={side} onChange={setPicked} label="Which side" />
      {fix[0] ? (
        <FixCard mistake={fix[0]} beginner={beginner} />
      ) : !busy ? (
        <Card className="gap-1 px-4 py-4">
          <Text className="text-lg font-black">Your {COLOR[side]} openings look good</Text>
          <Text className="leading-6 text-muted-foreground">
            {kept
              ? `Apart from the ${kept === 1 ? 'move' : 'moves'} you chose to keep, nothing you repeat here costs you much.`
              : 'Nothing you repeat here costs you much. Your mistakes come later in the game.'}
          </Text>
        </Card>
      ) : null}
      {practise}
      {rows.length > 0 && (
        <>
          <SectionTitle>{side === 'b' ? 'What you play against' : 'What you play'}</SectionTitle>
          <Card className="gap-0 overflow-hidden py-0">
            {rows.map((r, i) => (
              <Row
                key={r.path.join()}
                first={!i}
                position={after(r.path, side)}
                title={rowTitle(r, beginner)}
                body={plural(r.games, 'game')}
                onPress={() => router.push({ pathname: '/lines/line', params: { side, path: r.path.join('_') } })}
              />
            ))}
          </Card>
        </>
      )}
      {(gaps.length > 0 || fix.length > 1) && (
        <Card className="gap-0 py-0">
          {fix.slice(1, 4).map((m, i) => (
            <LinkRow
              key={m.spot.key}
              first={!i}
              title={pathText(m.spot.path)}
              detail={`You play ${moveLabel(m.spot.ply, m.move.san)} in ${m.move.games} of ${plural(m.spot.games, 'game')}.`}
              onPress={() => router.push(`/lines/fix/${m.spot.key}`)}>
              <Tag kind="fix">Costs you too</Tag>
            </LinkRow>
          ))}
          {gaps.map((o, i) => (
            <LinkRow
              key={o.spot.key}
              first={!i && fix.length < 2}
              title={beginner ? 'You keep changing your move' : pathText(o.spot.path)}
              detail={`${o.spot.moves.length} different moves in ${o.spot.games} games. Pick one, and you won’t have to think here.`}
              onPress={() => router.push(`/lines/fix/${o.spot.key}`)}>
              <Tag kind="open">Pick one move</Tag>
            </LinkRow>
          ))}
        </Card>
      )}
      {chosen.length > 0 && (
        <>
          <SectionTitle>Moves you chose</SectionTitle>
          <Card className="gap-0 py-0">
            {chosen.map(([key, p], i) => (
              <LinkRow
                key={key}
                first={!i}
                title={beginner ? sanWords(p.san).replace(/^./, (c) => c.toUpperCase()) : moveLabel(p.path.length, p.san)}
                detail={`${p.path.length ? `After ${pathText(p.path)}` : 'Your first move'}${p.kept ? '. Kept, though there’s a better one.' : p.was ? `, instead of ${p.was}.` : '.'}`}
                onPress={() => router.push(`/lines/fix/${key}`)}
              />
            ))}
          </Card>
        </>
      )}
      <Text className="text-center text-xs text-muted-foreground">From {plural(games.length, 'game')} in the last three months.</Text>
    </>
  );
}

const SIDES = (['w', 'b'] as const).map((s) => ({ key: s, label: COLOR[s] }));

/** The board after some moves, from the side you play. */
function after(path: string[], side: Side) {
  const c = new Chess();
  for (const san of path) c.move(san);
  const m = c.history({ verbose: true }).at(-1);
  return { fen: c.fen(), flipped: side === 'b', squares: m && [m.from, m.to] };
}

/** "1.d4 d5" as Black is "1.d4: you play 1…d5"; for a player just starting, "Pawn to d5, against pawn to d4". */
function rowTitle(r: LineRow, beginner: boolean) {
  const [a, b] = r.path;
  if (beginner) return r.side === 'b' ? `${capital(sanWords(b))}, against ${sanWords(a)}` : `${capital(sanWords(a))}, against ${sanWords(b)}`;
  return r.side === 'b' ? `${moveLabel(0, a)}: you play ${moveLabel(1, b)}` : `${moveLabel(0, a)}, against ${moveLabel(1, b)}`;
}
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
