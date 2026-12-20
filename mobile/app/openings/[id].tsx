import { PlanList } from '@/components/plan-list';
import { StaticBoard } from '@/components/static-board';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { getOpening, numbered } from '@lib/opening-plans';
import { linesFor } from '@lib/opening-trainer';
import { getStructure } from '@lib/structures';
import { TRAPS } from '@lib/traps';
import { Chess } from 'chess.js';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { Platform, ScrollView, useWindowDimensions, View } from 'react-native';

const SERIF = { fontFamily: Platform.select({ ios: 'Georgia', default: 'serif' }) };

export default function OpeningScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const o = getOpening(id);
  const { width } = useWindowDimensions();
  const boardSize = Math.floor((width - 32) / 8) * 8;
  const fen = React.useMemo(() => {
    if (!o) return undefined;
    const c = new Chess();
    o.moves.split(' ').forEach((m) => c.move(m));
    return c.fen();
  }, [o]);

  if (!o || !fen) {
    return (
      <View className="flex-1 items-center justify-center p-6">
        <Stack.Screen options={{ title: 'Opening' }} />
        <Text className="text-muted-foreground">This opening isn't in the library.</Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Opening' }} />
      <ScrollView contentContainerClassName="gap-4 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <View className="gap-1">
          <Text className="text-2xl font-semibold tracking-tight">{o.name}</Text>
          <Text className="text-sm text-muted-foreground">{numbered(o.moves)}</Text>
        </View>
        <Text style={SERIF} className="text-base leading-6">
          {o.idea}
        </Text>
        <StaticBoard fen={fen} size={boardSize} />
        {linesFor(o.id).length > 0 && (
          <Button onPress={() => router.push(`/drill/${o.id}`)}>
            <Text>Practise this opening</Text>
          </Button>
        )}
        <PlanList title="Plans for White" items={o.white} />
        <PlanList title="Plans for Black" items={o.black} />
        {!!o.structures?.length && (
          <View className="gap-2">
            <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">Structures it often leads to</Text>
            {o.structures.map((s) => (
              <Button key={s} variant="outline" onPress={() => router.push(`/structures/${s}`)}>
                <Text>{getStructure(s)?.name}</Text>
              </Button>
            ))}
          </View>
        )}
        {TRAPS.some((t) => t.openingId === o.id) && (
          <View className="gap-2">
            <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">Traps in this opening</Text>
            {TRAPS.filter((t) => t.openingId === o.id).map((t) => (
              <Button key={t.id} variant="outline" onPress={() => router.push(`/traps/${t.id}`)}>
                <Text>{t.name}</Text>
              </Button>
            ))}
          </View>
        )}
      </ScrollView>
    </>
  );
}
