import { noteOpened } from '@/lib/activity';
import { GradeBadge } from '@/components/game-ui';
import { TrapClip } from '@/components/trap-clip';
import { PlayItOut } from '@/components/play-it-out';
import { OUTCOME, PuzzleBoard } from '@/components/puzzle-board';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { fetchTrapClip, sendTrapClip } from '@/lib/share';
import { getTraps, recordTrap } from '@/lib/store';
import { formatEval } from '@lib/analysis';
import { getOpening } from '@lib/opening-plans';
import type { Grade } from '@lib/srs';
import { getTrap, numberedFrom, plyLabel, trapCheck, trapLine, trapPuzzle, TRAPS, type Trap } from '@lib/traps';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Play, Share2 } from 'lucide-react-native';
import * as React from 'react';
import { ActivityIndicator, Platform, ScrollView, useWindowDimensions, View } from 'react-native';

// One trap: the board plays the moves that lead into it, then you find the punish, then why it works
// and how not to fall for it. After that the whole trap can be watched, or sent as a video.
const SERIF = { fontFamily: Platform.select({ ios: 'Georgia', default: 'serif' }) };
const COLOR = { w: 'White', b: 'Black' } as const;
const score = (e: { cp?: number; mate?: number }) =>
  e.mate !== undefined ? `${e.mate > 0 ? 'White' : 'Black'} mates in ${Math.abs(e.mate)}` : formatEval(e);

export default function TrapScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = getTrap(id);
  if (!t) {
    return (
      <View className="flex-1 items-center justify-center p-6">
        <Stack.Screen options={{ title: 'Trap' }} />
        <Text className="text-muted-foreground">This trap isn't in the school.</Text>
      </View>
    );
  }

  return <TrapLesson key={t.id} t={t} />;
}

function TrapLesson({ t }: { t: Trap }) {
  const { width } = useWindowDimensions();
  const boardSize = Math.floor((width - 32) / 8) * 8;
  const [outcome, setOutcome] = React.useState<Grade>();
  // The moves play by themselves the first time you meet a trap. A trap you've done opens on its puzzle.
  const [met] = React.useState(() => !!getTraps()[t.id]);
  const [clip, setClip] = React.useState<'lead' | 'all' | undefined>(met ? undefined : 'lead');
  const [asked, setAsked] = React.useState(met); // the puzzle has been shown, and keeps its misses and hint under a clip
  const [sending, setSending] = React.useState(false);
  const [error, setError] = React.useState<string>();
  const here = React.useRef(true); // on screen, not left or under another
  useFocusEffect(
    React.useCallback(() => {
      here.current = true;
      return () => {
        here.current = false;
      };
    }, [])
  );
  React.useEffect(() => noteOpened('trap', t.id), [t]);
  const puzzle = React.useMemo(() => trapPuzzle(t), [t]);

  const l = trapLine(t);
  const mistake = plyLabel(l.ply, l.sans.at(-1)!);
  const lead = numberedFrom(1, l.sans.slice(0, -1));
  const check = trapCheck(t.id);
  const opening = t.openingId ? getOpening(t.openingId) : undefined;

  function done(o: Grade) {
    setOutcome(o);
    recordTrap(t.id, o);
  }

  function watched() {
    setClip(undefined);
    setAsked(true);
  }

  async function share() {
    setSending(true);
    setError(undefined);
    try {
      const clip = await fetchTrapClip(t.id);
      if (here.current) await sendTrapClip(clip); // not over another screen, if you've moved on
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That didn’t work. Try again.');
    }
    setSending(false);
  }

  function next() {
    // The next trap you haven't punished yet; once all are done, simply the next one.
    const progress = getTraps();
    const at = TRAPS.findIndex((x) => x.id === t.id);
    const order = [...TRAPS.slice(at + 1), ...TRAPS.slice(0, at)];
    const n = order.find((x) => !progress[x.id]?.found) ?? order[0];
    router.replace(`/traps/${n.id}`);
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Trap school' }} />
      <ScrollView contentContainerClassName="gap-4 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <View className="gap-1">
          <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">{t.opening}</Text>
          <Text className="text-2xl font-black tracking-tight">{t.name}</Text>
          {!clip && (
            <Text className="text-sm text-muted-foreground">
              {lead} <Text className="text-sm font-semibold text-foreground">{mistake}??</Text>
            </Text>
          )}
        </View>
        {clip && <TrapClip key={clip} trap={t} size={boardSize} part={clip} onDone={watched} />}
        {asked && (
          <View className="gap-4" style={clip && { display: 'none' }}>
            <Text style={SERIF} className="text-base leading-6">
              {t.bait}
            </Text>
            <Text className="font-bold">
              {COLOR[l.trapper]} to play and punish {mistake}
            </Text>
            <PuzzleBoard puzzle={puzzle} size={boardSize} outcome={outcome} onDone={done} />
            <View className="flex-row gap-2">
              <Button variant="outline" className="flex-1" onPress={() => setClip(outcome ? 'all' : 'lead')}>
                <Icon as={Play} size={16} />
                <Text>{outcome ? 'Watch it all' : 'Watch the moves'}</Text>
              </Button>
              {outcome && (
                <Button variant="outline" className="flex-1" disabled={sending} onPress={share}>
                  {sending ? <ActivityIndicator size="small" /> : <Icon as={Share2} size={16} />}
                  <Text>Share clip</Text>
                </Button>
              )}
            </View>
            {error && <Text className="text-center text-sm text-muted-foreground">{error}</Text>}
          </View>
        )}

        {outcome && !clip && (
          <>
            <Card className="gap-2 py-4">
              <CardHeader className="px-4">
                <View className="flex-row items-center justify-between gap-2">
                  <CardTitle className="flex-1">{numberedFrom(l.ply + 1, l.punish.map((m) => m.san))}</CardTitle>
                  <GradeBadge grade={outcome}>{OUTCOME[outcome]}</GradeBadge>
                </View>
                {check && (
                  <CardDescription>
                    Engine: {plyLabel(l.ply, check.best)} {score(check.before)} · {mistake} {score(check.after)}
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent className="gap-2 px-4">
                <Text style={SERIF} className="text-base leading-6">
                  {t.point}
                </Text>
                {l.then.length > 0 && (
                  <Text className="text-sm text-muted-foreground">
                    The full trap: {numberedFrom(l.ply + 1 + l.punish.length, l.then.map((m) => m.san))}
                  </Text>
                )}
              </CardContent>
            </Card>
            <View className="gap-1.5 rounded-lg bg-secondary p-3">
              <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">
                How not to fall for it as {COLOR[l.victim]}
              </Text>
              <Text className="text-sm">{t.avoid}</Text>
            </View>
            <PlayItOut
              moves={[...l.ucis, ...l.punish.map((m) => m.uci), ...l.then.map((m) => m.uci)]}
              side={l.trapper}
              from={{ title: `From the ${t.name}`, plan: t.point }}
            />
          </>
        )}

        {!clip && (
          <View className="flex-row gap-2">
            {opening && (
              <Button variant="outline" className="flex-1" onPress={() => router.push(`/openings/${opening.id}`)}>
                <Text numberOfLines={1}>Plans: {opening.name}</Text>
              </Button>
            )}
            <Button variant={outcome ? 'default' : 'outline'} className="flex-1" onPress={next}>
              <Text>{outcome ? 'Next trap' : 'Skip'}</Text>
            </Button>
          </View>
        )}
      </ScrollView>
    </>
  );
}
