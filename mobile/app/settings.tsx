import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { UsernameForm } from '@/components/username-form';
import { adsActive, useAdPrivacyOptions } from '@/lib/ads';
import { APP_NAME } from '@/lib/brand';
import { evalCount } from '@/lib/db';
import { updateAccount, useAccount } from '@/lib/my-games';
import { askForReminders, notificationsAllowed, permissionBlocked, registerNewGamesCheck, requestPermission, scheduleReminders } from '@/lib/notifications';
import { getDeck } from '@/lib/store';
import { router } from 'expo-router';
import * as React from 'react';
import { Linking, ScrollView, Switch, View } from 'react-native';

// Usernames, notifications and the development screen. Shown as a sheet over the home screen.
export default function SettingsScreen() {
  const account = useAccount();
  const [allowed, setAllowed] = React.useState<boolean | null>(null);
  const cached = React.useMemo(() => evalCount(), []);
  const adPrivacy = useAdPrivacyOptions();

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

  async function setNewGames(on: boolean) {
    if (on && (await permissionBlocked())) return Linking.openSettings();
    updateAccount({ newGames: on });
    if (on) setAllowed(await requestPermission());
    await registerNewGamesCheck();
  }

  return (
    <ScrollView contentContainerClassName="gap-6 p-4 pb-12" keyboardShouldPersistTaps="handled">
        <View className="gap-3">
          <Text className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Your accounts</Text>
          <UsernameForm submitLabel="Save" onSaved={() => router.back()} />
        </View>

        <View className="gap-3">
          <Text className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Notifications</Text>
          <Card className="gap-0 py-0">
            <Row
              title="Mistakes to review"
              detail="A reminder at 9:00 on the mornings cards fall due."
              value={!!account.reminders && allowed === true}
              onChange={setReminders}
            />
            <View className="mx-4 h-px bg-border" />
            <Row
              title="New games"
              detail="A check every few hours, when iOS allows, for games played since you last looked."
              value={account.newGames !== false && allowed === true}
              onChange={setNewGames}
            />
          </Card>
          {allowed === false && account.reminders && (
            <Text className="text-sm text-muted-foreground">Notifications are off for {APP_NAME} in the phone's Settings.</Text>
          )}
        </View>

        {adsActive && (
          <View className="gap-2">
            <Text className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Ads</Text>
            <Text className="text-sm text-muted-foreground">
              {APP_NAME} shows at most one ad a day, after you finish a lesson. Ads are never personalized.
            </Text>
            {adPrivacy.required && (
              <Button
                variant="outline"
                onPress={() => {
                  // Google's form can't open over this sheet: close Settings, then show it.
                  router.back();
                  adPrivacy.open().catch(() => undefined);
                }}>
                <Text>Ad privacy choices</Text>
              </Button>
            )}
          </View>
        )}

        <View className="gap-2">
          <Text className="text-xs font-medium uppercase tracking-wide text-muted-foreground">On this phone</Text>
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
