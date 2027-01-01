import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { getAccount, setUsernames, SITES, syncGames } from '@/lib/my-games';
import { findPlayer, SITE_NAME, type Site, type Usernames } from '@lib/importers';
import * as React from 'react';
import { ActivityIndicator, View } from 'react-native';

/**
 * Chess.com and Lichess usernames. Each filled-in name is checked with its site before saving (and
 * saved as the site spells it); the first fetch of games starts right after.
 */
export function UsernameForm({
  submitLabel,
  quiet,
  onSaved,
}: {
  submitLabel: string;
  /** The button comes once there's something to save. */ quiet?: boolean;
  onSaved: () => void;
}) {
  const saved = getAccount();
  const [names, setNames] = React.useState<Usernames>({ chesscom: saved.chesscom ?? '', lichess: saved.lichess ?? '' });
  const [errors, setErrors] = React.useState<Partial<Record<Site, string>>>({});
  const [busy, setBusy] = React.useState(false);
  const filled = SITES.filter((s) => names[s]?.trim());
  const changed = SITES.some((s) => (names[s]?.trim() ?? '') !== (saved[s] ?? ''));

  async function submit() {
    setBusy(true);
    setErrors({});
    const found: Usernames = {};
    const errs: Partial<Record<Site, string>> = {};
    // One site after the other; each site's own queue keeps to its rate limit.
    for (const site of filled) {
      try {
        found[site] = await findPlayer(site, names[site]!);
      } catch (e) {
        errs[site] = e instanceof Error ? e.message : `${SITE_NAME[site]} couldn't be reached. Check your connection.`;
      }
    }
    setBusy(false);
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setUsernames(found);
    syncGames({ force: true }).catch(() => undefined);
    onSaved();
  }

  return (
    <View className="gap-4">
      {SITES.map((site) => (
        <View key={site} className="gap-1.5">
          <Text className="text-sm font-bold">{SITE_NAME[site]} username</Text>
          <Input
            // Uncontrolled: with `value`, a busy JS thread (the engine loading at launch) writes an
            // older value back over what was just typed, dropping letters.
            defaultValue={names[site]}
            onChangeText={(v) => {
              setNames((n) => ({ ...n, [site]: v }));
              setErrors((e) => ({ ...e, [site]: undefined }));
            }}
            placeholder={site === 'chesscom' ? 'e.g. Hikaru' : 'e.g. DrNykterstein'}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            textContentType="username"
            returnKeyType="done"
            aria-invalid={!!errors[site]}
            className={errors[site] ? 'border-destructive' : undefined}
            accessibilityLabel={`${SITE_NAME[site]} username`}
          />
          {errors[site] && <Text className="text-sm text-destructive">{errors[site]}</Text>}
        </View>
      ))}
      <Text className="text-sm text-muted-foreground">
        Fill in one or both. They stay on this phone and are only sent to Chess.com or Lichess to fetch your games.
      </Text>
      {(!quiet || changed) && (
        <Button onPress={submit} disabled={busy || (!filled.length && !changed)}>
          {busy && <ActivityIndicator size="small" />}
          <Text>{busy ? 'Checking…' : submitLabel}</Text>
        </Button>
      )}
    </View>
  );
}
