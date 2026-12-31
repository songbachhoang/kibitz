import { Skia, type SkImage } from '@shopify/react-native-skia';
import { Asset } from 'expo-asset';
import * as React from 'react';

// The pieces, drawn by scripts/make-pieces.mjs at three sizes, so a piece is never shrunk to less than half
// (it would look ragged). Read once for the whole app: a board that opens later has its pieces at once.

const FILES = [
  { cell: 64, file: require('@/assets/pieces/sheet-64.png') },
  { cell: 128, file: require('@/assets/pieces/sheet-128.png') },
  { cell: 256, file: require('@/assets/pieces/sheet-256.png') },
];
export const SHEET_ORDER = 'pnbrqk';

type Sheet = { cell: number; image: SkImage };
let sheets: Sheet[] | null = null;
let loading: Promise<void> | undefined;
const waiting = new Set<() => void>();

export function loadSheets() {
  loading ??= (async () => {
    const assets = await Asset.loadAsync(FILES.map((f) => f.file));
    const images = await Promise.all(assets.map(async (a) => Skia.Image.MakeImageFromEncoded(await Skia.Data.fromURI(a.localUri ?? a.uri))));
    if (images.some((i) => !i)) throw new Error('pieces not read');
    sheets = FILES.map(({ cell }, i) => ({ cell, image: images[i]! }));
    waiting.forEach((f) => f());
  })().catch(() => {
    loading = undefined; // the next board tries again
  });
  return loading;
}

/** The sheet to draw a square of so many pixels from. */
export const sheetFor = (px: number) => sheets?.find((s) => s.cell >= px * 0.9) ?? sheets?.at(-1) ?? null;

/** The sheets, once they're there. */
export function useSheet() {
  return React.useSyncExternalStore(
    (f) => {
      waiting.add(f);
      if (!sheets) loadSheets();
      return () => waiting.delete(f);
    },
    () => sheets,
    () => sheets
  );
}
