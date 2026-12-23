import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { pickBackup, restoreBackup, shareBackup } from '@/lib/backup';
import { getAccount, hasUsername } from '@/lib/my-games';
import { CANCELABLE } from '@/lib/utils';
import { describeBackup, switches, type Backup } from '@lib/backup';
import { SITE_NAME } from '@lib/importers';
import * as Haptics from 'expo-haptics';
import * as React from 'react';
import { ActivityIndicator, Alert, Platform, View } from 'react-native';

// Saving your progress to a file and getting it back: in Settings, and on the first screen for a new phone.

const DRIVE = Platform.OS === 'ios' ? 'iCloud Drive' : 'Google Drive';
const dateOf = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const messageOf = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.');

/** Asks before joining a backup with a phone that's in use. */
function confirm(b: Backup): Promise<boolean> {
  const mine = getAccount();
  const changes = switches(mine, b.identity).map(
    (s) => `${SITE_NAME[s]} changes from ${mine[s]} to ${b.identity[s]}, and ${mine[s]}’s games leave this phone.`
  );
  const body = [`Saved ${dateOf(b.at)}: ${describeBackup(b)}.`, ...(changes.length ? changes : ['It adds to what’s on this phone. Nothing here is lost.'])];
  return new Promise((resolve) =>
    Alert.alert(
      'Restore this backup?',
      body.join('\n\n'),
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Restore', style: changes.length ? 'destructive' : 'default', onPress: () => resolve(true) },
      ],
      { ...CANCELABLE, onDismiss: () => resolve(false) }
    )
  );
}

/** Picks a file and restores it; `done` says what came back. */
function useRestore() {
  const [busy, setBusy] = React.useState(false);
  const [done, setDone] = React.useState<string>();
  async function restore() {
    setBusy(true);
    setDone(undefined);
    try {
      const b = await pickBackup();
      const inUse = hasUsername(getAccount()) || getAccount().noAccount;
      if (!b || (inUse && !(await confirm(b)))) return;
      restoreBackup(b);
      setDone(`Restored: ${describeBackup(b)}.`);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    } catch (e) {
      Alert.alert('That file couldn’t be restored', messageOf(e), undefined, CANCELABLE);
    } finally {
      setBusy(false);
    }
  }
  return { busy, done, restore };
}

/** Settings: save a backup, or restore one. */
export function BackupSection() {
  const { busy, done, restore } = useRestore();
  const [saving, setSaving] = React.useState(false);
  async function save() {
    setSaving(true);
    try {
      await shareBackup();
    } catch (e) {
      Alert.alert('The backup couldn’t be saved', messageOf(e), undefined, CANCELABLE);
    } finally {
      setSaving(false);
    }
  }
  return (
    <View className="gap-3">
      <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">Backup</Text>
      <Text className="text-sm text-muted-foreground">
        Your games, reviews, lessons and streak in one file. Keep it in {DRIVE}, or send it to your other phone and restore it there.
      </Text>
      <View className="flex-row gap-3">
        <Button className="flex-1" variant="secondary" onPress={save} disabled={saving || busy}>
          {saving && <ActivityIndicator size="small" />}
          <Text>Save a backup</Text>
        </Button>
        <Button className="flex-1" variant="outline" onPress={restore} disabled={saving || busy}>
          {busy && <ActivityIndicator size="small" />}
          <Text>Restore</Text>
        </Button>
      </View>
      {done && (
        <Text className="text-sm text-primary" accessibilityLiveRegion="polite">
          {done}
        </Text>
      )}
    </View>
  );
}

/** The first screen: a new phone, with a backup from the old one. */
export function RestoreLink() {
  const { busy, restore } = useRestore();
  return (
    <Button variant="link" className="self-center px-0" onPress={restore} disabled={busy}>
      <Text>Restore a backup</Text>
    </Button>
  );
}
