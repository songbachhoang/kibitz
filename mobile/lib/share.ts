import { APP_NAME, WEB_URL } from '@/lib/brand';
import { getAccount } from '@/lib/my-games';
import { forSharing, sharedPgn, whoWon } from '@lib/share';
import { packGame, SHARE_PATH, type LinkSpot } from '@lib/share-link';
import type { GameMeta } from '@lib/types';
import { makeImageFromView } from '@shopify/react-native-skia';
import * as Clipboard from 'expo-clipboard';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type * as React from 'react';
import { PixelRatio, Share, type View } from 'react-native';

// Sending a game out of the app: a picture, a link with the whole game in it, or its moves. All made on
// the phone and handed to its share sheet. What each says is `src/lib/share.ts`. A trap's clip is a
// video made ahead of time, fetched from the site.

/** The picture is 1080 pixels wide on every phone: this many points of its screen. */
export const PICTURE_WIDTH = 1080 / PixelRatio.get();

const FILE = 'matewise-game-';

/** The game as others will see it, with your username where it says "You". */
export function asShared(game: GameMeta, names: boolean): GameMeta {
  const { chesscom, lichess } = getAccount();
  return forSharing(game, { names, me: chesscom ?? lichess });
}

/** Takes the picture of a drawn card and opens the share sheet with it. */
export async function sharePicture(card: React.RefObject<View | null>) {
  const image = await makeImageFromView(card);
  if (!image) throw new Error('The picture couldn’t be made. Try again.');
  for (const f of Paths.cache.list()) if (f instanceof File && f.name.startsWith(FILE)) f.delete();
  const file = new File(Paths.cache, `${FILE}${Date.now().toString(36)}.png`);
  file.create({ overwrite: true });
  file.write(image.encodeToBytes());
  image.dispose();
  await Sharing.shareAsync(file.uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: 'Share the picture' });
}

/** A trap's video, fetched from the site. They're made by scripts/make-trap-clips.mts. */
export async function fetchTrapClip(id: string) {
  const folder = new Directory(Paths.cache, 'clips');
  folder.create({ intermediates: true, idempotent: true });
  const file = new File(folder, `matewise-${id}.mp4`);
  try {
    // Fetched again each time: the video may have been made anew since.
    await File.downloadFileAsync(`${WEB_URL}/clips/${id}.mp4`, file, { idempotent: true });
  } catch {
    throw new Error('The clip couldn’t be fetched. Check your connection and try again.');
  }
  return file;
}

export const sendTrapClip = (clip: File) => Sharing.shareAsync(clip.uri, { mimeType: 'video/mp4', UTI: 'public.mpeg-4', dialogTitle: 'Share the clip' });

export const linkTo = (game: GameMeta, at: LinkSpot) => `${WEB_URL}${SHARE_PATH}#${packGame(game, at)}`;

export async function shareLink(game: GameMeta, at: LinkSpot) {
  const says = at.find ? 'Can you find the move?' : whoWon(game);
  await Share.share({ message: `${says}\n${linkTo(game, at)}` }, { dialogTitle: `Share from ${APP_NAME}` });
}

export const copyMoves = (game: GameMeta) => Clipboard.setStringAsync(sharedPgn(game));
