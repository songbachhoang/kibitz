import { THEME } from '@/lib/theme';
import { useDeck } from '@/lib/store';
import { deckStatus } from '@lib/srs';
import { NativeTabs } from 'expo-router/unstable-native-tabs';

// The three places the app lives, as a native tab bar: your games, training, and you.
export default function TabsLayout() {
  const due = deckStatus(useDeck(), Date.now()).due.length;
  const night = THEME.dark;
  return (
    <NativeTabs tintColor={night.primary} iconColor={{ default: night.mutedForeground, selected: night.primary }} badgeBackgroundColor={night.gold}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Games</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'rectangle.stack', selected: 'rectangle.stack.fill' }} md="sports_esports" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="train">
        <NativeTabs.Trigger.Label>Train</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'target', selected: 'scope' }} md="fitness_center" />
        {due > 0 && <NativeTabs.Trigger.Badge>{String(due)}</NativeTabs.Trigger.Badge>}
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="you">
        <NativeTabs.Trigger.Label>You</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'person.crop.circle', selected: 'person.crop.circle.fill' }} md="person" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
