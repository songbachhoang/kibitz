import { col, placement, row } from '@/components/board/geometry';
import { SHEET_ORDER, sheetFor, useSheet } from '@/components/board/sheet';
import { BOARD_COLORS } from '@/lib/theme';
import { FilterMode, ImageFormat, MipmapMode, Skia } from '@shopify/react-native-skia';
import * as React from 'react';
import { Image, PixelRatio, View, type ViewStyle } from 'react-native';

// A position as a picture: for lists, cards and anything you look at but don't play on. Each one is drawn
// once and kept, so a long list scrolls as pictures do.

type Look = { fen: string; size: number; flipped?: boolean; squares?: readonly string[]; labels?: boolean };

const drawn = new Map<string, string>();
const KEEP = 160;

function draw({ fen, size, flipped, squares = [] }: Look): string | undefined {
  const px = Math.round((size * PixelRatio.get()) / 8) * 8;
  const key = [fen.split(' ')[0], px, flipped ? 1 : 0, squares.join('')].join('|');
  const had = drawn.get(key);
  if (had) return had;
  const sheet = sheetFor((px / 8) * 1.3);
  const surface = sheet && Skia.Surface.Make(px, px);
  if (!surface) return undefined;
  const canvas = surface.getCanvas();
  const cell = px / 8;
  const paint = Skia.Paint();
  const fill = (x: number, y: number, color: string) => {
    paint.setColor(Skia.Color(color));
    canvas.drawRect(Skia.XYWHRect(x * cell, y * cell, cell, cell), paint);
  };
  const X = (sq: string) => (flipped ? 7 - col(sq) : col(sq));
  const Y = (sq: string) => (flipped ? 7 - row(sq) : row(sq));
    // Small, the squares go a shade deeper so that the white pieces stand out.
  const [light, dark] = size > 140 ? [BOARD_COLORS.white, BOARD_COLORS.black] : ['#c3d0e8', '#6d86b5'];
  for (let i = 0; i < 64; i++) fill(i % 8, i >> 3, (i + (i >> 3)) % 2 ? dark : light);
  for (const sq of squares) fill(X(sq), Y(sq), BOARD_COLORS.lastMoveHighlight);
  const pieces = Skia.Paint();
  pieces.setAntiAlias(true);
  // A few pieces on a small board are drawn larger than their squares, or it looks empty.
  const all = Object.entries(placement(fen));
  const grow = size > 140 ? 1 : all.length <= 8 ? 1.38 : all.length <= 14 ? 1.18 : 1.06;
  const side = cell * grow;
  // Kept on the board at the edges, clear of its rounded corners.
  const at = (c: number) => Math.max(cell * 0.1, Math.min(px - side - cell * 0.1, (c + 0.5) * cell - side / 2));
  for (const [sq, code] of all) {
    const src = Skia.XYWHRect(SHEET_ORDER.indexOf(code[1]) * sheet.cell, code[0] === 'w' ? 0 : sheet.cell, sheet.cell, sheet.cell);
    canvas.drawImageRectOptions(sheet.image, src, Skia.XYWHRect(at(X(sq)), at(Y(sq)), side, side), FilterMode.Linear, MipmapMode.None, pieces);
  }
  surface.flush();
  const uri = `data:image/png;base64,${surface.makeImageSnapshot().encodeToBase64(ImageFormat.PNG)}`;
  if (drawn.size >= KEEP) drawn.delete(drawn.keys().next().value!);
  drawn.set(key, uri);
  return uri;
}

export function MiniBoard({ radius = 8, style, ...look }: Look & { radius?: number; style?: ViewStyle }) {
  const ready = !!useSheet();
  const { fen, size, flipped } = look;
  const squares = look.squares?.join('') ?? '';
  const uri = React.useMemo(
    () => (ready ? draw({ fen, size, flipped, squares: squares.match(/../g) ?? [] }) : undefined),
    [ready, fen, size, flipped, squares]
  );
  return (
    <View
      style={[{ width: size, height: size, borderRadius: radius, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: BOARD_COLORS.black }, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {uri ? <Image source={{ uri }} style={{ width: size, height: size }} fadeDuration={0} /> : null}
    </View>
  );
}
