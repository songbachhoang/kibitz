import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { OPENING_GROUPS, OPENINGS, openingGroup } from '@lib/opening-plans';
import { STRUCTURES } from '@lib/structures';
import { router, Stack } from 'expo-router';
import * as React from 'react';
import { Pressable, ScrollView, View } from 'react-native';

// The plans library: what each common opening is about, and the pawn structures the middlegame turns on.
export default function OpeningsScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Plans' }} />
      <ScrollView contentContainerClassName="gap-5 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        {OPENING_GROUPS.map((group) => (
          <Section key={group} title={group}>
            {OPENINGS.filter((o) => openingGroup(o) === group).map((o, i) => (
              <Row key={o.id} first={i === 0} title={o.name} body={o.idea} onPress={() => router.push(`/openings/${o.id}`)} />
            ))}
          </Section>
        ))}
        <Section title="Pawn structures">
          {STRUCTURES.map((s, i) => (
            <Row key={s.id} first={i === 0} title={s.name} body={s.summary} onPress={() => router.push(`/structures/${s.id}`)} />
          ))}
        </Section>
      </ScrollView>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-2">
      <Text className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{title}</Text>
      <Card className="gap-0 py-1">{children}</Card>
    </View>
  );
}

function Row({ first, title, body, onPress }: { first: boolean; title: string; body: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} className={`gap-0.5 px-4 py-3 active:bg-secondary ${first ? '' : 'border-t border-border'}`}>
      <Text className="font-medium">{title}</Text>
      <Text className="text-sm text-muted-foreground" numberOfLines={2}>
        {body}
      </Text>
    </Pressable>
  );
}
