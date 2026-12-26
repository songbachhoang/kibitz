import { Text } from '@/components/ui/text';
import { APP_NAME } from '@/lib/brand';
import { MOVE_COLOR, MOVE_GLYPH } from '@/lib/move-badge';
import { BOARD_COLORS, THEME } from '@/lib/theme';
import type { Card } from '@lib/share';
import * as React from 'react';
import { Image, View } from 'react-native';

// The picture a game is shared as: 4 by 5, the board on top and what happened under it. Everything is
// sized in hundredths of its width (`u`), so the preview and the picture that goes out are the same.

const night = THEME.dark;
const PIECES: Record<string, number> = {
  P: require('react-native-chessboard/src/assets/wp.png'),
  N: require('react-native-chessboard/src/assets/wn.png'),
  B: require('react-native-chessboard/src/assets/wb.png'),
  R: require('react-native-chessboard/src/assets/wr.png'),
  Q: require('react-native-chessboard/src/assets/wq.png'),
  K: require('react-native-chessboard/src/assets/wk.png'),
  p: require('react-native-chessboard/src/assets/bp.png'),
  n: require('react-native-chessboard/src/assets/bn.png'),
  b: require('react-native-chessboard/src/assets/bb.png'),
  r: require('react-native-chessboard/src/assets/br.png'),
  q: require('react-native-chessboard/src/assets/bq.png'),
  k: require('react-native-chessboard/src/assets/bk.png'),
};

export function ShareCard({ card, width, find }: { card: Card; width: number; find?: boolean }) {
  const u = width / 100;
  const line = card.line && (
    <Words size={find ? 5.3 : 5.6} u={u} lines={2} weight="800" color={find ? night.mutedForeground : night.foreground}>
      {card.line}
    </Words>
  );
  const title = (
    <Words size={find ? 9.6 : 12} u={u} weight="900">
      {card.title}
    </Words>
  );
  return (
    <View
      style={{
        width,
        height: width * 1.25,
        backgroundColor: night.background,
        paddingTop: 5.5 * u,
        paddingBottom: 5 * u,
        paddingHorizontal: (find ? 7 : 10) * u,
      }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Picture: ${[card.title, card.line, card.foot].filter(Boolean).join('. ').replace('?.', '?')}`}>
      {find && (
        <View style={{ gap: 1.6 * u, marginBottom: 4 * u }}>
          {title}
          {line}
        </View>
      )}
      <View className="items-center">
        <CardBoard card={card} size={(find ? 74 : 80) * u} />
      </View>
      {!find && (
        <View style={{ gap: 0.8 * u, marginTop: 3 * u }}>
          {title}
          {line}
        </View>
      )}
      <View className="mt-auto flex-row items-center justify-between" style={{ gap: 4 * u }}>
        <View className="flex-1">
          <Words size={4.2} u={u} weight="700" color={night.mutedForeground}>
            {card.foot}
          </Words>
        </View>
        <Image source={require('@/assets/images/icon.png')} style={{ width: 7.6 * u, height: 7.6 * u, borderRadius: 1.9 * u, marginRight: -1.8 * u }} />
        <Words size={4.6} u={u} weight="900">
          {APP_NAME}
        </Words>
      </View>
    </View>
  );
}

/** Text of the picture: its size never follows the phone's text size, and long names shrink to fit. */
function Words({
  size,
  u,
  lines = 1,
  weight,
  color = night.foreground,
  children,
}: {
  size: number;
  u: number;
  lines?: number;
  weight: '700' | '800' | '900';
  color?: string;
  children: string;
}) {
  return (
    <Text
      allowFontScaling={false}
      numberOfLines={lines}
      adjustsFontSizeToFit
      minimumFontScale={0.6}
      style={{ fontSize: size * u, lineHeight: size * u * 1.18, fontWeight: weight, color }}>
      {children}
    </Text>
  );
}

/** A position as plain images: quick to draw, and it comes out in a picture. */
export function CardBoard({ card, size }: { card: Pick<Card, 'fen' | 'flipped' | 'last' | 'badge'>; size: number }) {
  const s = size / 8;
  const at = (square: string) => {
    const x = square.charCodeAt(0) - 97;
    const y = 8 - Number(square[1]);
    return card.flipped ? { x: 7 - x, y: 7 - y } : { x, y };
  };
  const placed: { square: string; piece: string }[] = [];
  card.fen
    .split(' ')[0]
    .split('/')
    .forEach((row, y) => {
      let x = 0;
      for (const c of row) {
        if (Number(c)) x += Number(c);
        else placed.push({ square: `${String.fromCharCode(97 + x++)}${8 - y}`, piece: c });
      }
    });
  const box = (square: string) => ({ position: 'absolute' as const, left: at(square).x * s, top: at(square).y * s, width: s, height: s });
  const badge = card.badge && { ...at(card.badge.square), cls: card.badge.cls };
  const b = s * 0.72;
  return (
    <View style={{ width: size, height: size }}>
      <View style={{ width: size, height: size, borderRadius: s * 0.25, overflow: 'hidden', backgroundColor: BOARD_COLORS.white }}>
        {Array.from({ length: 64 }, (_, i) => {
          const x = i % 8;
          const y = Math.floor(i / 8);
          return (x + y) % 2 ? (
            <View key={i} style={{ position: 'absolute', left: x * s, top: y * s, width: s, height: s, backgroundColor: BOARD_COLORS.black }} />
          ) : null;
        })}
        {card.last?.map((q) => (
          <View key={q} style={[box(q), { backgroundColor: BOARD_COLORS.lastMoveHighlight }]} />
        ))}
        {placed.map(({ square, piece }) => (
          <Image key={square} source={PIECES[piece]} style={box(square)} fadeDuration={0} />
        ))}
      </View>
      {badge && (
        // On the piece's corner, kept inside the board's edge.
        <View
          className="items-center justify-center"
          style={{
            position: 'absolute',
            left: Math.min(size - b * 0.8, (badge.x + 1) * s - b * 0.6),
            top: Math.max(-b * 0.2, badge.y * s - b * 0.4),
            width: b,
            height: b,
            borderRadius: b / 2,
            borderWidth: b * 0.08,
            borderColor: night.background,
            backgroundColor: MOVE_COLOR[badge.cls],
          }}>
          <Text allowFontScaling={false} style={{ fontSize: b * 0.46, lineHeight: b * 0.58, fontWeight: '900', color: '#0b1020' }}>
            {MOVE_GLYPH[badge.cls]}
          </Text>
        </View>
      )}
    </View>
  );
}
