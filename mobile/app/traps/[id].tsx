import { noteOpened } from '@/lib/activity';
import { TrapClip } from '@/components/trap-clip';
import { PlayItOut } from '@/components/play-it-out';
import { PuzzleStage } from '@/components/puzzle-stage';
import { ResultSheet, Stage, StageEmpty } from '@/components/stage';
import { Text } from '@/components/ui/text';
import { uncover } from '@/lib/motion';
import { fetchTrapClip, sendTrapClip } from '@/lib/share';
import { getTraps, recordTrap } from '@/lib/store';
import { formatEval } from '@lib/analysis';
import { getOpening } from '@lib/opening-plans';
import type { Grade } from '@lib/srs';
import { getTrap, numberedFrom, plyLabel, trapCheck, trapLine, trapPuzzle, TRAPS, type Trap } from '@lib/traps';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { BookOpen, Play, Share2 } from 'lucide-react-native';
import * as React from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';

// One trap: the board plays the moves that lead into it, then you find the punish, then why it works
// and how not to fall for it. After that the whole trap can be watched, or sent as a video.
const COLOR = { w: 'White', b: 'Black' } as const;
const score = (e: { cp?: number; mate?: number }) => (e.mate !== undefined ? `${e.mate > 0 ? 'White' : 'Black'} mates in ${Math.abs(e.mate)}` : formatEval(e));

export default function TrapScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = getTrap(id);
  if (!t) return <StageEmpty>This trap isn't in the school.</StageEmpty>;
  return <TrapLesson key={t.id} t={t} />;
}

function TrapLesson({ t }: { t: Trap }) {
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

  const found = TRAPS.filter((x) => getTraps()[x.id]?.found).length;
  return (
    <View className="flex-1 bg-background">
      {/* Not collapsable: a wrapper that comes and goes would put the puzzle back on top of the fading clip. */}
      <View collapsable={false} className="flex-1" accessibilityElementsHidden={!!clip} importantForAccessibility={clip ? 'no-hide-descendants' : 'auto'}>
        <Stage done={found} total={TRAPS.length} count={`${found}/${TRAPS.length}`}>
          {asked && (
            <View className="flex-1">
              <PuzzleStage
                puzzle={puzzle}
                eyebrow={`${t.name} · they played ${mistake}`}
                title={`Punish it as ${COLOR[l.trapper]}`}
                ask={t.bait}
                outcome={outcome}
                onDone={done}
                onSkip={next}
                sheet={
                  outcome && (
                    <ResultSheet
                      grade={outcome}
                      title={
                        outcome === 'revealed'
                          ? numberedFrom(
                              l.ply + 1,
                              l.punish.map((m) => m.san)
                            )
                          : 'Trap sprung!'
                      }
                      note={t.point}
                      next="Next trap"
                      onNext={next}
                      extra={
                        <PlayItOut
                          moves={[...l.ucis, ...l.punish.map((m) => m.uci), ...l.then.map((m) => m.uci)]}
                          side={l.trapper}
                          from={{ title: `From the ${t.name}`, plan: t.point }}
                        />
                      }>
                      <View className="gap-1 rounded-2xl bg-black/20 p-3.5">
                        <Text className="text-[15px] font-black">If you’re {COLOR[l.victim]}</Text>
                        <Text className="text-[15px] leading-[21px]">{t.avoid}</Text>
                      </View>
                      {check && (
                        <Text className="text-[13px] leading-[18px] text-foreground/70">
                          Stockfish: {plyLabel(l.ply, check.best)} {score(check.before)}, but {mistake} {score(check.after)}.
                        </Text>
                      )}
                      <View className="flex-row flex-wrap gap-x-5 gap-y-3 pb-1">
                        <Link icon={Play} onPress={() => setClip('all')}>
                          Watch it all
                        </Link>
                        <Link icon={Share2} busy={sending} onPress={share}>
                          Share the clip
                        </Link>
                        {opening && (
                          <Link icon={BookOpen} onPress={() => router.push(`/openings/${opening.id}`)}>
                            {opening.name}
                          </Link>
                        )}
                      </View>
                      {error && <Text className="text-[13px] text-foreground/70">{error}</Text>}
                    </ResultSheet>
                  )
                }
              />
            </View>
          )}
        </Stage>
      </View>
      {clip && (
        // Over the puzzle, and fades away from it: the board under it stands the same.
        <Animated.View key={clip} exiting={uncover} className="absolute inset-0">
          <TrapClip trap={t} part={clip} onDone={watched} />
        </Animated.View>
      )}
    </View>
  );
}

function Link({ icon: As, busy, onPress, children }: { icon: typeof Play; busy?: boolean; onPress: () => void; children: string }) {
  return (
    <Pressable onPress={onPress} disabled={busy} accessibilityRole="button" hitSlop={8} className="flex-row items-center gap-1.5 active:opacity-60">
      {busy ? <ActivityIndicator size="small" /> : <As size={17} strokeWidth={2.5} color="#c3cbdd" />}
      <Text className="text-[15px] font-extrabold text-foreground/80">{children}</Text>
    </Pressable>
  );
}
