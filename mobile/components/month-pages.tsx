import { BoardArrows } from '@/components/board-arrows';
import { MoveIcon } from '@/components/game-ui';
import { CardBoard } from '@/components/share-card';
import { Panel } from '@/components/ui/raised';
import { Text } from '@/components/ui/text';
import type { MonthView } from '@/lib/month';
import { THEME } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { useWeek } from '@/lib/week';
import { WeekGoals } from '@/components/week-card';
import {
  addMonths,
  MIN_GAMES,
  choiceMove,
  choiceSpot,
  choiceTitle,
  costText,
  monthName,
  wentText,
  whereText,
  won,
  type Choice,
  type ReportMoment,
  type ReportPage,
} from '@lib/report';
import { focusText } from '@lib/week';
import * as React from 'react';
import { useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';

// What each swipe of the monthly report says. The same pages are drawn for the shared picture, where
// text keeps one size whatever the phone's setting. None of them has a player's name on it.

const night = THEME.dark;
const RED = '#ff4d57';
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

const InPicture = React.createContext(false);
function T({ className, ...props }: React.ComponentProps<typeof Text>) {
  return <Text allowFontScaling={!React.useContext(InPicture)} className={className} {...props} />;
}

export function MonthPage({ page, view, width, picture = false }: { page: ReportPage; view: MonthView; width: number; picture?: boolean }) {
  const body = {
    quiet: () => <Quiet view={view} />,
    went: () => <Went view={view} width={width} />,
    cost: () => <Cost view={view} width={width} />,
    best: () => <Best view={view} width={width} />,
    openings: () => <Openings view={view} />,
    plan: () => <Plan view={view} picture={picture} />,
  }[page];
  return (
    <InPicture.Provider value={picture}>
      <View className="gap-4">{body()}</View>
    </InPicture.Provider>
  );
}

function Title({ children, detail }: { children: string; detail?: string }) {
  return (
    <View className="gap-1.5">
      <T className="text-[28px] font-black leading-[33px] tracking-tight" accessibilityRole="header">
        {children}
      </T>
      {detail ? <T className="text-base leading-[22px] text-muted-foreground">{detail}</T> : null}
    </View>
  );
}

// -------------------------------------------------------------------------------------- How it went

function Went({ view, width }: { view: MonthView; width: number }) {
  const { report } = view;
  const t = wentText(report);
  const rise = report.rating && report.rating.to > report.rating.from;
  return (
    <>
      <Title>{t.title}</Title>
      <View>
        <T className={cn('text-[64px] font-black leading-[70px] tabular-nums', rise ? 'text-gold' : 'text-foreground')}>{t.big}</T>
        <T className="text-base font-bold text-muted-foreground">{t.detail}</T>
      </View>
      {report.rating && report.rating.line.length > 2 && <RatingLine line={report.rating.line} width={width} />}
      <View className="flex-row gap-2.5">
        <Count n={report.win} label="won" color={night.primary} />
        <Count n={report.draw} label="drawn" color={night.mutedForeground} />
        <Count n={report.loss} label="lost" color={RED} />
      </View>
      <View className="gap-1">
        <T className="text-sm font-bold">{t.days}</T>
        {t.accuracy ? <T className="text-sm font-bold">{t.accuracy}</T> : null}
      </View>
    </>
  );
}

function Count({ n, label, color }: { n: number; label: string; color: string }) {
  return (
    <View className="flex-1 rounded-2xl bg-card p-3" accessible accessibilityLabel={`${n} ${label}`}>
      <T className="text-2xl font-black tabular-nums" style={{ color }}>
        {n}
      </T>
      <T className="text-xs font-bold text-muted-foreground">{label}</T>
    </View>
  );
}

function RatingLine({ line, width }: { line: number[]; width: number }) {
  const h = 110;
  const pad = 8;
  const [low, high] = [Math.min(...line), Math.max(...line)];
  const x = (i: number) => pad + (i / (line.length - 1)) * (width - 2 * pad);
  const y = (v: number) => h - pad - ((v - low) / (high - low || 1)) * (h - 2 * pad);
  const last = line.length - 1;
  return (
    <View className="gap-1" accessible accessibilityRole="image" accessibilityLabel={`Rating from ${line[0]} to ${line[last]}, highest ${high}, lowest ${low}`}>
      <Svg width={width} height={h}>
        <Polyline
          points={line.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
          fill="none"
          stroke={night.gold}
          strokeWidth={3}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <Circle cx={x(0)} cy={y(line[0])} r={5} fill={night.background} stroke={night.gold} strokeWidth={3} />
        <Circle cx={x(last)} cy={y(line[last])} r={6} fill={night.gold} />
      </Svg>
      <View className="flex-row justify-between">
        <T className="text-xs font-bold tabular-nums text-muted-foreground">{line[0]}</T>
        <T className="text-xs font-bold tabular-nums text-muted-foreground">
          highest {high}, lowest {low}
        </T>
        <T className="text-xs font-bold tabular-nums text-gold">{line[last]}</T>
      </View>
    </View>
  );
}

function Quiet({ view: { report } }: { view: MonthView }) {
  const did = [report.games && `played ${plural(report.games, 'game')}`, report.trained && `trained on ${plural(report.trained, 'day')}`]
    .filter(Boolean)
    .join(' and ');
  return (
    <>
      <Title detail={did ? `You ${did}.` : 'No games and no training.'}>{`A quiet ${monthName(report.month)}`}</Title>
      {report.games > 0 && (
        <View className="flex-row gap-2.5">
          <Count n={report.win} label="won" color={night.primary} />
          <Count n={report.draw} label="drawn" color={night.mutedForeground} />
          <Count n={report.loss} label="lost" color={RED} />
        </View>
      )}
    </>
  );
}

// ------------------------------------------------------------------------------------------- Boards

function Position({ m, width, color }: { m: ReportMoment; width: number; color: string }) {
  // On the phone it leaves room for the words under it.
  const { height } = useWindowDimensions();
  const size = Math.floor(Math.min(width, React.useContext(InPicture) ? 340 : height * 0.34) / 8) * 8;
  const flipped = m.side === 'b';
  const [from, to] = [m.played.uci.slice(0, 2), m.played.uci.slice(2, 4)];
  return (
    <View className="items-center">
      <View style={{ width: size, height: size }}>
        <CardBoard card={{ fen: m.fen, flipped, last: [from, to] }} size={size} />
        <BoardArrows size={size} flipped={flipped} arrows={[{ from, to, color }]} />
      </View>
    </View>
  );
}

function Tag({ children, cls }: { children: string; cls: ReportMoment['cls'] }) {
  return (
    <View className="flex-row items-center gap-2 self-start rounded-full bg-card py-1.5 pl-1.5 pr-3.5">
      <MoveIcon cls={cls} size={24} />
      <T className="text-sm font-extrabold">{children}</T>
    </View>
  );
}

function Cost({ view, width }: { view: MonthView; width: number }) {
  const { report, cost } = view;
  if (!report.cost.ready) {
    const { reviewed } = report.cost;
    return (
      <>
        <Title detail="It takes five reviewed games to tell a habit from a bad day.">What cost you most</Title>
        <Panel className="gap-3 px-4 py-4" accessible accessibilityLabel={`${reviewed} of ${MIN_GAMES} games reviewed`}>
          <View className="flex-row gap-2">
            {Array.from({ length: MIN_GAMES }, (_, i) => (
              <View key={i} className={cn('h-3 flex-1 rounded-full', i < reviewed ? 'bg-primary' : 'bg-secondary')} />
            ))}
          </View>
          <T className="font-extrabold">
            {reviewed} of {MIN_GAMES} games from {monthName(report.month)} reviewed
          </T>
        </Panel>
      </>
    );
  }
  const t = costText(report.cost, report.month);
  return (
    <>
      <Title detail={t.detail}>{t.title}</Title>
      {cost && (
        <>
          <Position m={cost} width={width} color={RED} />
          <Tag cls={cost.cls}>{whereText(cost)}</Tag>
          {cost.note ? <T className="text-base leading-[22px]">{cost.note}</T> : null}
        </>
      )}
    </>
  );
}

function Best({ view, width }: { view: MonthView; width: number }) {
  const m = view.best!;
  return (
    <>
      <Title detail={whereText(m)}>Your move of the month</Title>
      <Position m={m} width={width} color={night.primary} />
      <Tag cls={m.cls}>{m.cls === 'brilliant' ? 'Brilliant' : 'The only good move'}</Tag>
      {m.note ? <T className="text-base leading-[22px]">{m.note}</T> : null}
    </>
  );
}

// ----------------------------------------------------------------------------------------- Openings

function Openings({ view: { report, beginner } }: { view: MonthView }) {
  return (
    <>
      <Title detail={`From ${plural(report.games, 'game')} in ${monthName(report.month)}, by the moves you played.`}>
        {choiceTitle(report.openings[0], beginner)}
      </Title>
      {report.openings.map((c) => (
        <View key={`${c.side} ${c.after.join(' ')}`} className="gap-3 rounded-2xl bg-card p-4">
          <T className="text-sm font-bold text-muted-foreground">{choiceSpot(c, beginner)}</T>
          {c.options.map((o) => (
            <Bar key={o.san} choice={c} option={o} beginner={beginner} />
          ))}
        </View>
      ))}
      <View className="flex-row gap-4">
        <Key color={night.primary}>Won</Key>
        <Key color={night.mutedForeground}>Drawn</Key>
        <Key color={RED}>Lost</Key>
      </View>
    </>
  );
}

function Bar({ choice, option: o, beginner }: { choice: Choice; option: Choice['options'][number]; beginner: boolean }) {
  return (
    <View className="gap-1.5" accessible accessibilityLabel={`You play ${choiceMove(choice, o.san, true)}: won ${o.win}, drew ${o.draw}, lost ${o.loss}`}>
      <View className="flex-row justify-between gap-3">
        <T className="flex-1 text-[15px] font-extrabold" numberOfLines={1}>
          You play {choiceMove(choice, o.san, beginner)}
        </T>
        <T className="text-[15px] font-bold tabular-nums">{won(o)}</T>
      </View>
      <View className="h-2.5 flex-row gap-0.5 overflow-hidden rounded-full">
        {o.win > 0 && <View style={{ flex: o.win, backgroundColor: night.primary }} />}
        {o.draw > 0 && <View style={{ flex: o.draw, backgroundColor: night.mutedForeground }} />}
        {o.loss > 0 && <View style={{ flex: o.loss, backgroundColor: RED }} />}
      </View>
    </View>
  );
}

function Key({ color, children }: { color: string; children: string }) {
  return (
    <View className="flex-row items-center gap-1.5">
      <View style={{ backgroundColor: color }} className="size-2.5 rounded-full" />
      <T className="text-xs font-bold text-muted-foreground">{children}</T>
    </View>
  );
}

// --------------------------------------------------------------------------------------------- Plan

function Plan({ view, picture }: { view: MonthView; picture: boolean }) {
  const week = useWeek();
  const focus = focusText(week.focus);
  return (
    <>
      <Title>{`Your plan for ${monthName(addMonths(view.report.month, 1))}`}</Title>
      <Panel tone="gold" className="gap-1.5">
        <T className="text-[13px] font-extrabold text-gold">Work on</T>
        <T className="text-xl font-black">{focus.title}</T>
        <T className="text-[15px] leading-[21px]">{focus.text}</T>
      </Panel>
      <View className="gap-1 rounded-3xl bg-card px-4 pb-1 pt-4">
        <T className="mb-1 text-base font-black">This week</T>
        <WeekGoals week={week} fixed={picture} />
      </View>
      <T className="text-sm text-muted-foreground">A new set of goals comes every Monday, sized to what you got done.</T>
    </>
  );
}
