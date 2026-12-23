import { newGamesText, planReminders } from '@lib/reminders';
import type { Card } from '@lib/srs';
import * as BackgroundTask from 'expo-background-task';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { getAccount, syncGames, updateAccount } from './my-games';

// Local notifications only: nothing is pushed from a server. Two kinds:
// - due-card reminders, scheduled on the phone from the deck and redone whenever it changes;
// - "N new games ready", from a background check of the saved usernames (iOS decides when it runs,
//   roughly every few hours at best). Games are reviewed when you open them, not in the background:
//   iOS gives a background task about 30 s with no guarantee, and a review takes about that long.

// Android's categories: what the phone's own settings call them. No sound, as on iPhone.
const CHANNELS = { due: 'Mistakes to review', games: 'New games' };
async function channel(id: keyof typeof CHANNELS) {
  if (Platform.OS !== 'android') return undefined;
  await Notifications.setNotificationChannelAsync(id, { name: CHANNELS[id], importance: Notifications.AndroidImportance.DEFAULT, sound: null });
  return id;
}

const DUE_PREFIX = 'kibitz-due-';
export const NEW_GAMES_TASK = 'kibitz-new-games';
/** Minutes between background checks; iOS treats this as a minimum and often waits longer. */
const CHECK_EVERY_MIN = 6 * 60;

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export async function notificationsAllowed() {
  return (await Notifications.getPermissionsAsync()).granted;
}

/**
 * Asks for permission (iOS shows its prompt once; afterwards this only reads the answer) and records
 * the choice. Called from a button the player taps, never at launch.
 */
export async function askForReminders(deck: Card[]) {
  const granted = await requestPermission();
  updateAccount({ reminders: granted });
  if (granted) {
    await scheduleReminders(deck);
    await registerNewGamesCheck();
  }
  return granted;
}

/** iOS's prompt (shown once per install; afterwards this only reads the answer). Banners, no sound. */
export async function requestPermission() {
  return (await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: false, allowBadge: false } })).granted;
}

/** True once the player said no in iOS's prompt: only the phone's Settings can turn it on now. */
export async function permissionBlocked() {
  const p = await Notifications.getPermissionsAsync();
  return !p.granted && !p.canAskAgain;
}

export function declineReminders() {
  updateAccount({ reminders: false });
}

/** Replaces the scheduled due-card reminders with a fresh plan for this deck. */
export async function scheduleReminders(deck: Card[], now = Date.now()) {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(scheduled.filter((n) => n.identifier.startsWith(DUE_PREFIX)).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
  if (!getAccount().reminders || !(await notificationsAllowed())) return [];
  const plan = planReminders(deck, now);
  const channelId = await channel('due');
  for (const r of plan) {
    await Notifications.scheduleNotificationAsync({
      identifier: `${DUE_PREFIX}${r.at}`,
      content: { title: r.title, body: r.body, data: { url: '/review' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId },
    });
  }
  return plan;
}

/** Shows "N new games ready" now, if the player allowed notifications and didn't turn this off. */
export async function notifyNewGames(count: number) {
  const a = getAccount();
  if (!count || a.newGames === false || !(await notificationsAllowed())) return;
  const t = newGamesText(count);
  const channelId = await channel('games');
  await Notifications.scheduleNotificationAsync({ content: { ...t, data: { url: '/games' } }, trigger: channelId ? { channelId } : null });
}

// The task must be defined when the JS bundle loads (also when iOS wakes the app in the background),
// so this runs at import time; the root layout imports this file.
TaskManager.defineTask(NEW_GAMES_TASK, async () => {
  try {
    const { fresh } = await syncGames();
    await notifyNewGames(fresh.length);
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

/** Turns on the background check once there's a username to check. Safe to call repeatedly. */
export async function registerNewGamesCheck() {
  const a = getAccount();
  if (!(a.chesscom || a.lichess) || a.newGames === false) {
    if (await TaskManager.isTaskRegisteredAsync(NEW_GAMES_TASK)) await BackgroundTask.unregisterTaskAsync(NEW_GAMES_TASK);
    return false;
  }
  if ((await BackgroundTask.getStatusAsync()) !== BackgroundTask.BackgroundTaskStatus.Available) return false;
  if (!(await TaskManager.isTaskRegisteredAsync(NEW_GAMES_TASK))) {
    await BackgroundTask.registerTaskAsync(NEW_GAMES_TASK, { minimumInterval: CHECK_EVERY_MIN });
  }
  return true;
}
