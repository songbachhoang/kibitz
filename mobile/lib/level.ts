import { getAccount, hasUsername, updateAccount, useAccount, useMyGames, type Account, type MyGame } from '@/lib/my-games';
import { levelFromGames, settleLevel, type Level, type RatedLevel } from '@lib/levels';
import * as React from 'react';

// The player's level. Nobody is asked for it: it follows the rating in your own games, and Settings can
// override it. Without a rating it's Just starting (or what was answered back when the app did ask).

export type LevelInfo = {
  level: Level;
  /** What the rating says, whether or not it's being used. */
  rated?: RatedLevel;
  /** Picked in Settings instead of the rating's. */
  picked: boolean;
};

function levelInfo(a: Account, games: MyGame[]): LevelInfo {
  const now = hasUsername(a) ? levelFromGames(games) : undefined;
  const rated = now && { ...now, level: settleLevel(a.ratedLevel, now) };
  if (a.levelPick) return { level: a.levelPick, rated, picked: true };
  const asked = a.level === 'auto' ? undefined : a.level;
  return { level: rated?.level ?? asked ?? (hasUsername(a) ? 'improving' : 'beginner'), rated, picked: false };
}

export function useLevelInfo(): LevelInfo {
  const account = useAccount();
  const games = useMyGames();
  return React.useMemo(() => levelInfo(account, games), [account, games]);
}

export const useLevel = (): Level => useLevelInfo().level;

/** A level picked in Settings. Picking the one your rating gives goes back to following the rating. */
export function pickLevel(level: Level, rated?: RatedLevel) {
  const patch = { levelPick: rated?.level === level ? undefined : level };
  if (getAccount().levelPick !== patch.levelPick) updateAccount(patch);
}
