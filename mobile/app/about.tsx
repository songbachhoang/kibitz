import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { APP_NAME, APP_SOURCE_URL, APP_VERSION, ENGINE_SOURCE_URL, NATIVE_ENGINE_SOURCE_URL, PRIVACY_URL, SUPPORT_URL, TAGLINE } from '@/lib/brand';
import * as Linking from 'expo-linking';
import { Stack } from 'expo-router';
import * as React from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';

// Name, version and the credits the bundled data and engine ask for (Stockfish is GPL-3; the
// Lichess puzzle and opening databases are CC0 but credited anyway).
const CREDITS = [
  { title: 'Stockfish 19', body: 'The chess engine, running on this phone. GPL-3 licence.', url: Platform.OS === 'web' ? ENGINE_SOURCE_URL : NATIVE_ENGINE_SOURCE_URL, link: 'Engine source code' },
  { title: 'Lichess puzzle database', body: 'Practice puzzles. Public domain (CC0).', url: 'https://database.lichess.org/#puzzles', link: 'database.lichess.org' },
  { title: 'Lichess chess-openings', body: 'Opening names and book moves. Public domain (CC0).', url: 'https://github.com/lichess-org/chess-openings', link: 'github.com/lichess-org/chess-openings' },
];

export default function AboutScreen() {
  return (
    <>
      <Stack.Screen options={{ title: `About ${APP_NAME}` }} />
      <ScrollView contentContainerClassName="gap-5 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <View className="gap-1">
          <Text className="text-2xl font-semibold tracking-tight">{APP_NAME}</Text>
          <Text className="text-muted-foreground">{TAGLINE}</Text>
          <Text className="text-sm text-muted-foreground">Version {APP_VERSION}</Text>
        </View>
        <Text className="text-sm">Your games, lessons and progress are kept on this phone. There are no accounts.</Text>
        <Card className="gap-0 py-1">
          {[
            { title: 'Privacy policy', url: PRIVACY_URL },
            { title: 'Help and support', url: SUPPORT_URL },
          ].map((l, i) => (
            <Pressable
              key={l.title}
              accessibilityRole="link"
              onPress={() => Linking.openURL(l.url).catch(() => {})}
              className={`px-4 py-3 active:bg-secondary ${i ? 'border-t border-border' : ''}`}>
              <Text className="font-bold text-primary">{l.title}</Text>
            </Pressable>
          ))}
        </Card>
        <Card className="gap-0 py-1">
          <Pressable
            accessibilityRole="link"
            onPress={() => Linking.openURL(APP_SOURCE_URL).catch(() => {})}
            className="gap-0.5 px-4 py-3 active:bg-secondary">
            <Text className="font-bold">Free software</Text>
            <Text className="text-sm text-muted-foreground">
              {APP_NAME} is open source under the GPL, version 3 or later: you can read, change and share its code.
            </Text>
            <Text className="text-sm text-primary underline">Source code</Text>
          </Pressable>
        </Card>
        <View className="gap-2">
          <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">Built with</Text>
          <Card className="gap-0 py-1">
            {CREDITS.map((c, i) => (
              <Pressable
                key={c.title}
                accessibilityRole="link"
                onPress={() => Linking.openURL(c.url).catch(() => {})}
                className={`gap-0.5 px-4 py-3 active:bg-secondary ${i ? 'border-t border-border' : ''}`}>
                <Text className="font-bold">{c.title}</Text>
                <Text className="text-sm text-muted-foreground">{c.body}</Text>
                <Text className="text-sm text-primary underline">{c.link}</Text>
              </Pressable>
            ))}
          </Card>
        </View>
      </ScrollView>
    </>
  );
}
