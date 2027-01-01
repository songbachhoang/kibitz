import { setSoundOn, useSoundOn } from '@/lib/sound';
import { BackupSection } from '@/components/backup';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { LevelSegment } from '@/components/level-picker';
import { UsernameForm } from '@/components/username-form';
import { APP_NAME } from '@/lib/brand';
import { evalCount } from '@/lib/db';
import { hasUsername, updateAccount, useAccount } from '@/lib/my-games';
import { askForReminders, notificationsAllowed, permissionBlocked, registerNewGamesCheck, requestPermission, scheduleReminders } from '@/lib/notifications';
import { pickLevel, useLevelInfo } from '@/lib/level';
import { getDeck } from '@/lib/store';
import { SITE_NAME } from '@lib/importers';
import { LEVELS } from '@lib/levels';
import { router, Stack } from 'expo-router';
import * as React from 'react';
import { Linking, Pressable, ScrollView, Switch, View } from 'react-native';

// Your level, usernames, notifications, backup and the development screen. Shown as a sheet over the home screen.
export default function SettingsScreen() {
  const account = useAccount();
  const { level, rated, picked } = useLevelInfo();
  const [allowed, setAllowed] = React.useState<boolean | null>(null);
  const cached = React.useMemo(() => evalCount(), []);

  React.useEffect(() => {
    notificationsAllowed().then(setAllowed, () => setAllowed(false));
  }, [account.reminders]);

  async function setReminders(on: boolean) {
    if (on) {
      // iOS asks only once; after an earlier "Don't allow" only the phone's Settings can turn it on.
      if (await permissionBlocked()) return Linking.openSettings();
      await askForReminders(getDeck());
    } else {
      updateAccount({ reminders: false });
      await scheduleReminders(getDeck());
    }
  }

  const sound = useSoundOn();

  async function setNewGames(on: boolean) {
    if (on && (await permissionBlocked())) return Linking.openSettings();
    updateAccount({ newGames: on });
    if (on) setAllowed(await requestPermission());
    await registerNewGamesCheck();
  }

  return (
    <ScrollView contentContainerClassName="gap-6 p-4 pb-12" keyboardShouldPersistTaps="handled">
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable onPress={() => router.back()} hitSlop={12} accessibilityRole="button" className="px-2">
              <Text className="text-[17px] font-extrabold text-primary">Done</Text>
            </Pressable>
          ),
        }}
      />
      <View className="gap-3">
        <Text className="text-[19px] font-black leading-6 tracking-tight">Your level</Text>
        <LevelSegment value={level} onChange={(l) => pickLevel(l, rated)} />
        <Text className="text-sm text-muted-foreground">
          {rated
            ? picked
              ? `You chose this level. Your ${SITE_NAME[rated.site]} rating (${rated.rating}) fits ${LEVELS[rated.level].name}: tap it to follow your rating.`
              : `Set from your ${SITE_NAME[rated.site]} rating (${rated.rating}), and it moves as you do.`
            : hasUsername(account)
              ? 'Your rating sets this once you have a rated game.'
              : 'Add your username below and your rating sets this for you.'}{' '}
          {LEVELS[level].changes}
        </Text>
      </View>

      <View className="gap-3">
        <Text className="text-[19px] font-black leading-6 tracking-tight">Your accounts</Text>
        {/* A fresh form when a restored backup changes the names. */}
        <UsernameForm key={`${account.chesscom} ${account.lichess}`} submitLabel="Save" quiet onSaved={() => router.back()} />
      </View>

      <View className="gap-3">
        <Text className="text-[19px] font-black leading-6 tracking-tight">Board</Text>
        <Card className="gap-0 py-0">
          <Row
            title="Sounds"
            detail="Moves, captures and answers. They stay quiet when your phone is on silent."
            value={sound}
            onChange={async (v) => setSoundOn(v)}
          />
        </Card>
      </View>

      <View className="gap-3">
        <Text className="text-[19px] font-black leading-6 tracking-tight">Notifications</Text>
        <Card className="gap-0 py-0">
          <Row
            title="Reminders"
            detail="At 9:00 on mornings with mistakes to review, and on the 1st when your month is ready."
            value={!!account.reminders && allowed === true}
            onChange={setReminders}
          />
          <View className="mx-4 h-px bg-border" />
          <Row
            title="New games"
            detail="A check every few hours, when your phone allows, for games played since you last looked."
            value={account.newGames !== false && allowed === true}
            onChange={setNewGames}
          />
        </Card>
        {allowed === false && account.reminders && (
          <Text className="text-sm text-muted-foreground">Notifications are off for {APP_NAME} in the phone's Settings.</Text>
        )}
      </View>

      <BackupSection />

      <View className="gap-2">
        <Text className="text-[19px] font-black leading-6 tracking-tight">On this phone</Text>
        <Text className="text-sm text-muted-foreground">
          {cached.toLocaleString()} positions cached, so games you've reviewed before come back instantly. Nothing is sent anywhere.
        </Text>
        <Button variant="outline" onPress={() => router.push('/engine-check')}>
          <Text>Engine check</Text>
        </Button>
      </View>
    </ScrollView>
  );
}

function Row({ title, detail, value, onChange }: { title: string; detail: string; value: boolean; onChange: (v: boolean) => Promise<void> }) {
  return (
    <CardHeader className="flex-row items-center gap-3 px-4 py-3">
      <View className="flex-1 gap-0.5">
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{detail}</CardDescription>
      </View>
      <Switch value={value} onValueChange={(v) => onChange(v).catch(() => undefined)} accessibilityLabel={title} />
    </CardHeader>
  );
}
