import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { castles960 } from '@lib/chess960';
import * as React from 'react';
import { View } from 'react-native';

/** Castling as a button, for Chess960: there the king can be next to his square, or on it already. */
export function CastleButtons({ fen, onCastle }: { fen: string; onCastle: (uci: string) => void }) {
  const ways = React.useMemo(() => castles960(fen), [fen]);
  if (!ways.length) return null;
  return (
    <View className="flex-row gap-2">
      {ways.map(({ uci, short }) => (
        <Button
          key={uci}
          size="sm"
          variant="secondary"
          className="flex-1"
          accessibilityHint={`Your king goes to the ${short ? 'g' : 'c'}-file`}
          onPress={() => onCastle(uci)}>
          <Text>{ways.length === 1 ? 'Castle' : short ? 'Castle short' : 'Castle long'}</Text>
        </Button>
      ))}
    </View>
  );
}
