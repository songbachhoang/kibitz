import { refreshOldAccuracy, syncGames, useAccount } from '@/lib/my-games';
import { registerNewGamesCheck, scheduleReminders } from '@/lib/notifications';
import { useDeck } from '@/lib/store';
import * as Notifications from 'expo-notifications';
import { router, type Href } from 'expo-router';
import * as React from 'react';
import { AppState } from 'react-native';

/**
 * Keeps the local notifications in step with the app, with no screen of its own: reschedules the
 * due-card reminders when the deck changes, keeps the background new-games check registered,
 * fetches new games when the app comes to the front, counts accuracy again in reviews from an older version,
 * and opens the right screen from a notification.
 */
export function Retention() {
  const deck = useDeck();
  const account = useAccount();

  React.useEffect(() => {
    if (account.reminders) scheduleReminders(deck).catch(() => undefined);
  }, [deck, account.reminders]);

  React.useEffect(() => {
    registerNewGamesCheck().catch(() => undefined);
  }, [account.chesscom, account.lichess, account.newGames]);

  React.useEffect(() => {
    syncGames().catch(() => undefined); // on launch; then each time the app comes back to the front
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') syncGames().catch(() => undefined);
    });
    return () => sub.remove();
  }, []);

  React.useEffect(() => {
    refreshOldAccuracy().catch(() => undefined);
  }, []);

  const response = Notifications.useLastNotificationResponse();
  React.useEffect(() => {
    const url = response?.notification.request.content.data?.url;
    if (typeof url === 'string' && url !== '/') router.push(url as Href);
  }, [response]);

  return null;
}
