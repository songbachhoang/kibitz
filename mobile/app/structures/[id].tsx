import { Row, Section } from '@/components/list';
import { Figure, Page, Points, usePageBoard } from '@/components/page';
import { StageEmpty } from '@/components/stage';
import { StaticBoard } from '@/components/static-board';
import { openingPosition } from '@/lib/positions';
import { OPENINGS } from '@lib/opening-plans';
import { getStructure } from '@lib/structures';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as React from 'react';

// One pawn structure: what it looks like, and the plans for each side.
export default function StructureScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = getStructure(id);
  const size = usePageBoard();

  if (!s) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <StageEmpty>This structure isn't in the library.</StageEmpty>
      </>
    );
  }
  const openings = OPENINGS.filter((o) => o.structures?.includes(s.id));

  return (
    <>
      <Stack.Screen options={{ title: 'Pawn structure' }} />
      <Page title={s.name} summary={s.summary}>
        <Figure>
          <StaticBoard fen={s.example.fen} squares={s.example.squares} size={size} />
        </Figure>
        {'both' in s.plans ? (
          <Points title="Plans for both sides" items={s.plans.both} />
        ) : (
          <>
            <Points title={`Plans for ${s.owner}`} items={s.plans.owner} />
            <Points title="Plans against it" items={s.plans.other} />
          </>
        )}
        {openings.length > 0 && (
          <Section title="Openings where it comes up">
            {openings.map((o, i) => (
              <Row key={o.id} first={i === 0} position={openingPosition(o.id)} title={o.name} body={o.idea} onPress={() => router.push(`/openings/${o.id}`)} />
            ))}
          </Section>
        )}
      </Page>
    </>
  );
}
