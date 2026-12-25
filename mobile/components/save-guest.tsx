import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { isGuest, saveGuest, useGame } from '@/lib/my-games';
import { Check, Download } from 'lucide-react-native';
import * as React from 'react';

/** Puts a game from a friend's link in your games. Nothing for a game that was there already. */
export function SaveGuest({ id, className }: { id: string; className?: string }) {
  useGame(id); // saving it changes the button
  const [wasGuest] = React.useState(() => isGuest(id));
  if (!wasGuest) return null;
  const saved = !isGuest(id);
  return (
    <Button variant="secondary" className={className} disabled={saved} onPress={() => saveGuest(id)}>
      <Icon as={saved ? Check : Download} size={20} className="text-foreground" />
      <Text accessibilityLiveRegion="polite">{saved ? 'Saved' : 'Save'}</Text>
    </Button>
  );
}
