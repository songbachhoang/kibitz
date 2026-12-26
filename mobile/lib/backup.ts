import { getRecent, setRecent } from '@/lib/activity';
import { getAccount, listGames, refreshOldAccuracy, restoreGames, storedGames, syncGames } from '@/lib/my-games';
import { getPrefs, getUnfinished, KEEP, setPrefs, setUnfinished } from '@/lib/play';
import { getProgress, setProgress } from '@/lib/store';
import { dayOf, getDays, setDays } from '@/lib/streak';
import { getWeek, setWeek } from '@/lib/week';
import { joinDays, joinPlaying, joinProgress, joinRecent, joinWeek, readBackup, writeBackup, type Backup } from '@lib/backup';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

// Your progress in one file: saved through the phone's own share sheet (iCloud Drive, Google Drive, a
// message to your other phone) and read back with its file picker. Nothing goes to us. What's in the
// file and how it joins what's here is `src/lib/backup.ts`. Left out: engine evals (they come back on
// their own), today's plan, and moves on Both sides you didn't save.

const NAME = 'matewise-backup-';

/** Writes the file and opens the share sheet with it. */
export async function shareBackup(now = Date.now()) {
  for (const f of Paths.cache.list()) if (f instanceof File && f.name.startsWith(NAME)) f.delete();
  const { chesscom, lichess, ratedLevel, levelPick, level, noAccount } = getAccount();
  const saved = {
    identity: { chesscom, lichess, ratedLevel, levelPick, level, noAccount },
    progress: getProgress(),
    days: getDays(),
    recent: getRecent(),
    playing: getUnfinished(),
    prefs: getPrefs(),
    week: getWeek(),
  };
  const file = new File(Paths.cache, `${NAME}${dayOf(now)}.json`);
  file.create({ overwrite: true });
  file.write(writeBackup(saved, storedGames(), now));
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Save your backup' });
}

/** Asks for a file and reads it. Undefined when nothing was picked; throws with a readable message when it isn't a backup. */
export async function pickBackup(): Promise<Backup | undefined> {
  // Any type: Google Drive and mail apps don't always call it JSON.
  const picked = await File.pickFileAsync();
  if (picked.canceled) return undefined;
  // The iPhone's picker answers before it has closed, and a question asked over it can ignore every tap.
  if (Platform.OS === 'ios') await new Promise((r) => setTimeout(r, 800));
  return readBackup(await picked.result.text());
}

/** Joins a backup with what's on the phone. What only adds goes first: if it stops halfway, restoring again finishes it. */
export function restoreBackup(b: Backup, now = Date.now()) {
  const playing = new Set(getUnfinished().map((g) => g.id)); // ended in the file, but taken back up here
  const ended = new Set(listGames().map((g) => g.id));
  // Without a plan first: one kept over the joined counts would see them as this week's work.
  const week = joinWeek(getWeek(), b.week);
  setWeek(undefined);
  setProgress(joinProgress(getProgress(), b.progress));
  setDays(joinDays(getDays(), b.days, dayOf(now)));
  setRecent(joinRecent(getRecent(), b.recent));
  setUnfinished(joinPlaying(getUnfinished(), b.playing, ended, KEEP));
  setPrefs({ ...b.prefs, ...getPrefs() });
  restoreGames(
    b.identity,
    b.games.filter((g) => !playing.has(g.meta.id))
  );
  if (week) setWeek(week);
  refreshOldAccuracy().catch(() => undefined); // the file may come from an older version
  syncGames({ force: true }).catch(() => undefined);
}
