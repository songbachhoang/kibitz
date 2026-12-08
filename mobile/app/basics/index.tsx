import { StartHere } from '@/components/start-here';
import { Text } from '@/components/ui/text';
import { Stack } from 'expo-router';
import * as React from 'react';
import { ScrollView } from 'react-native';

// Start here: the path for players who are just starting, from how the pieces move to a good opening.
export default function BasicsScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Start here' }} />
      <ScrollView contentContainerClassName="gap-4 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <Text className="text-muted-foreground">
          Six short units, played on the board: the pieces, check and mate, special moves, keeping your pieces safe, your first checkmates and a good start.
        </Text>
        <StartHere />
      </ScrollView>
    </>
  );
}
