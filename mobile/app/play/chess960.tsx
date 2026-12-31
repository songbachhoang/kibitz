import { BotChips, SidePicker } from '@/components/bot-ui';
import Chessboard, { type ChessboardRef } from '@/components/chess-board';
import { Footer, SectionTitle } from '@/components/game-ui';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { hasUnsaved } from '@/lib/board';
import { drawSide, setPrefs, startPlay, usePlayPrefs } from '@/lib/play';
import { BOARD_COLORS } from '@/lib/theme';
import { CANCELABLE } from '@/lib/utils';
import { CLASSIC, COUNT, startFen, titleOf } from '@lib/chess960';
import * as Haptics from 'expo-haptics';
import { router, Stack } from 'expo-router';
import { Shuffle } from 'lucide-react-native';
import * as React from 'react';
import { Alert, Keyboard, ScrollView, useWindowDimensions, View } from 'react-native';

// Chess960: draw a starting position (or type its number), then play it against a bot or move both sides.

const draw = () => Math.floor(Math.random() * COUNT);

export default function Chess960Screen() {
  const { width } = useWindowDimensions();
  const size = Math.floor((width - 32) / 8) * 8;
  const board = React.useRef<ChessboardRef>(null);
  const { bot, side } = usePlayPrefs();
  const [n, setN] = React.useState(draw);
  const [typed, setTyped] = React.useState(String(n));
  const [first] = React.useState(() => startFen(n));
  const typedN = /^\d{1,3}$/.test(typed) ? Number(typed) : undefined;
  const ok = !typed || (typedN !== undefined && typedN < COUNT);
  const flipped = side === 'b';

  React.useEffect(() => board.current?.resetBoard(startFen(n)), [n]);

  function shuffle() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    Keyboard.dismiss();
    const next = draw();
    setN(next);
    setTyped(String(next));
  }

  function bothSides() {
    const open = () => router.push({ pathname: '/board', params: { fen: startFen(n) } });
    if (!hasUnsaved()) return open();
    Alert.alert(
      'Leave the moves on your board?',
      'The free board has moves you haven’t saved. A new board takes their place.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Go to them', onPress: () => router.push('/board') },
        { text: 'Start a new board', style: 'destructive', onPress: open },
      ],
      CANCELABLE
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Chess960' }} />
      <ScrollView
        contentContainerClassName="gap-3 px-4 pb-8 pt-2"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentInsetAdjustmentBehavior="automatic">
        <View className="flex-row items-center gap-3">
          <Text className="font-extrabold">Position</Text>
          <Input
            value={typed}
            onChangeText={(v) => {
              setTyped(v);
              if (/^\d{1,3}$/.test(v) && Number(v) < COUNT) setN(Number(v));
              if (v.length === 3 && Number(v) < COUNT) Keyboard.dismiss(); // the number pad has no key for that
            }}
            onFocus={() => setTyped('')} // selectTextOnFocus misses some taps on iOS
            onBlur={() => setTyped(String(n))}
            placeholder={String(n)} // still the position while the field is empty
            keyboardType="number-pad"
            maxLength={3}
            accessibilityLabel={`Position number, 0 to ${COUNT - 1}`}
            className="h-[52px] w-[84px] text-center text-[17px] font-extrabold"
          />
          <Button variant="secondary" className="flex-1" onPress={shuffle}>
            <Icon as={Shuffle} size={18} className="text-foreground" />
            <Text>Shuffle</Text>
          </Button>
        </View>
        {!ok ? (
          <Text className="text-sm text-muted-foreground">Type a number from 0 to {COUNT - 1}.</Text>
        ) : (
          n === CLASSIC && <Text className="text-sm text-muted-foreground">This one is the ordinary starting position.</Text>
        )}

        <View style={{ width: size, height: size }} className="self-center overflow-hidden rounded-[6px]">
          <Chessboard ref={board} boardSize={size} fen={first} flipped={flipped} colors={BOARD_COLORS} gestureEnabled={false} />
        </View>

        <Text className="text-sm text-muted-foreground">Castle by moving the king onto your rook.</Text>

        <SidePicker />

        <SectionTitle>Against</SectionTitle>
        <BotChips value={bot.id} onChange={(id) => setPrefs({ bot: id })} />
      </ScrollView>
      <Footer>
        <Button variant="secondary" className="flex-1" onPress={bothSides}>
          <Text>Free board</Text>
        </Button>
        <Button className="flex-1" onPress={() => startPlay({ bot: bot.id, side: drawSide(side), start: startFen(n), from: { title: titleOf(n) } })}>
          <Text>Play</Text>
        </Button>
      </Footer>
    </>
  );
}
