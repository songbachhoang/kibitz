import { hasUsername, updateAccount, useAccount, useMyGames, type Account, type MyGame } from '@/lib/my-games';
import { suggestLevel, type Level } from '@lib/levels';
import * as React from 'react';

// The player's level on this phone, kept in the account record (`kibitz:account`). Installs from
// before levels have none and stay on Improving, the app as it was, until the player picks one.

export function effectiveLevel(a: Account, games: MyGame[]): Level {
  if (a.level === 'auto') return suggestLevel(games)?.level ?? (hasUsername(a) ? 'improving' : 'beginner');
  return a.level ?? 'improving';
}

export function useLevel(): Level {
  const account = useAccount();
  const games = useMyGames();
  return React.useMemo(() => effectiveLevel(account, games), [account, games]);
}

/** Choosing a level answers the one-time "choose your level" card too. */
export function setLevel(level: Level | 'auto') {
  updateAccount({ level, levelAsked: true });
}

/**
 * What Home should ask about the level, if anything: the one-time "choose your level" card on
 * installs from before levels, or a switch your ratings point to (offered once per level you hold).
 */
export function useLevelPrompt():
  | { kind: 'choose' }
  | { kind: 'suggest'; level: Level; site: 'chesscom' | 'lichess'; rating: number }
  | undefined {
  const account = useAccount();
  const games = useMyGames();
  return React.useMemo(() => {
    if (!hasUsername(account) || account.level === 'auto') return undefined;
    // Installs from before levels are on Improving: their ratings get a say before the generic card.
    const current = account.level ?? 'improving';
    const s = suggestLevel(games);
    if (s && s.level !== current && account.levelHintFor !== current) return { kind: 'suggest', ...s };
    if (account.level === undefined && !account.levelAsked) return { kind: 'choose' };
    return undefined;
  }, [account, games]);
}

/** Answers a rating suggestion: switch to it, or keep the level you have. Either way it isn't asked again. */
export function answerSuggestion(current: Level, switchTo?: Level) {
  updateAccount(switchTo ? { level: switchTo, levelHintFor: switchTo, levelAsked: true } : { levelHintFor: current, levelAsked: true });
}
