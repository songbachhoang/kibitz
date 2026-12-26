import { refreshOldAccuracy, syncGames, useAccount, useMyGames } from '@/lib/my-games';
import { registerNewGamesCheck, scheduleReminders } from '@/lib/notifications';
import { useDeck } from '@/lib/store';
import { useDays } from '@/lib/streak';
import { monthOf } from '@lib/report';
import * as Notifications from 'expo-notifications';
import { router, type Href } from 'expo-router';
import * as React from 'react';
import { AppState } from 'react-native';

/**
 * Keeps the local notifications in step with the app, with no screen of its own: reschedules the
 * reminders when the deck changes or a month gets going, keeps the background new-games check registered,
 * fetches new games when the app comes to the front, counts accuracy again in reviews from an older version,
 * and opens the right screen from a notification.
 */
export function Retention() {
  const deck = useDeck();
  const account = useAccount();
  const games = useMyGames();
  const days = useDays();
  // The month's first game or training day: from then on its report is worth a reminder.
  const month = monthOf(Date.now()); // eslint-disable-line react-hooks/purity
  const active = games.some((g) => g.side && monthOf(g.endTime) === month) || days.some((d) => d.startsWith(month));

  React.useEffect(() => {
    if (account.reminders) scheduleReminders(deck).catch(() => undefined);
  }, [deck, account.reminders, month, active]);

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
