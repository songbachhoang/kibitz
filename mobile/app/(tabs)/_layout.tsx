import { THEME } from '@/lib/theme';
import { hasUsername, useAccount } from '@/lib/my-games';
import { useDeck } from '@/lib/store';
import { deckStatus } from '@lib/srs';
import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { Platform } from 'react-native';

const night = THEME.dark;

// Android's own bar is grey and names only the tab you're on.
const ANDROID_BAR =
  Platform.OS === 'android' ? ({ backgroundColor: night.card, indicatorColor: night.secondary, labelVisibilityMode: 'labeled' } as const) : {};

// The five places the app lives, as a native tab bar: today's plan, your games, playing, training, and you.
export default function TabsLayout() {
  const due = deckStatus(useDeck(), Date.now()).due.length;
  const account = useAccount();
  // No tab bar until the first-run question (your username) is answered.
  const onboarding = !hasUsername(account) && !account.noAccount;
  return (
    <NativeTabs
      hidden={onboarding}
      tintColor={night.primary}
      iconColor={{ default: night.mutedForeground, selected: night.primary }}
      // The number is always white, so the badge is a red it reads on.
      badgeBackgroundColor="#e5383f"
      {...ANDROID_BAR}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md="home" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="games">
        <NativeTabs.Trigger.Label>Games</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'rectangle.stack', selected: 'rectangle.stack.fill' }} md="sports_esports" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="play">
        <NativeTabs.Trigger.Label>Play</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'play.circle', selected: 'play.circle.fill' }} md="play_circle" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="train">
        <NativeTabs.Trigger.Label>Train</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'dumbbell', selected: 'dumbbell.fill' }} md="fitness_center" />
        {due > 0 && <NativeTabs.Trigger.Badge>{String(due)}</NativeTabs.Trigger.Badge>}
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="you">
        <NativeTabs.Trigger.Label>You</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'person.crop.circle', selected: 'person.crop.circle.fill' }} md="person" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
