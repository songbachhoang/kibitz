import { Text } from '@/components/ui/text';
import { THEME } from '@/lib/theme';
import { Panel } from '@/components/ui/raised';
import { SectionTitle } from '@/components/game-ui';
import { Check } from 'lucide-react-native';
import * as React from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';

// The parts of a page you read: an idea, an endgame, a pawn structure.

/** The board on a page: as wide as its text, no wider than reads well on a tablet. */
export const usePageBoard = () => Math.floor(Math.min(useWindowDimensions().width - 32, 440) / 8) * 8;

export function Page({ title, summary, children }: { title: string; summary?: string; children: React.ReactNode }) {
  return (
    <ScrollView className="flex-1" contentContainerClassName="gap-5 px-4 pb-10 pt-2" contentInsetAdjustmentBehavior="automatic">
      <View className="gap-1.5">
        <Text className="text-[28px] font-black leading-[33px] tracking-tight" accessibilityRole="header">
          {title}
        </Text>
        {summary ? <Text className="text-[17px] leading-6 text-muted-foreground">{summary}</Text> : null}
      </View>
      {children}
    </ScrollView>
  );
}

/** Paragraphs to read. */
export function Prose({ children }: { children: readonly string[] }) {
  return (
    <View className="gap-3">
      {children.map((p, i) => (
        <Text key={i} className="text-[17px] leading-[26px]">
          {p}
        </Text>
      ))}
    </View>
  );
}

/** A board with a line under it. */
export function Figure({ caption, children }: { caption?: string; children: React.ReactNode }) {
  return (
    <View className="gap-2.5">
      {children}
      {caption ? <Text className="px-2 text-center text-[15px] leading-5 text-muted-foreground">{caption}</Text> : null}
    </View>
  );
}

/** Things to look for or do, each with a tick. */
export function Points({ title, items, className }: { title: string; items: readonly string[]; className?: string }) {
  return (
    <View className="gap-2.5">
      <SectionTitle className="mt-0">{title}</SectionTitle>
      <Panel className={className}>
        <View className="gap-3">
          {items.map((s, i) => (
            <View key={i} className="flex-row gap-3">
              <View className="mt-0.5 size-5 items-center justify-center rounded-full bg-primary/20">
                <Check size={12} strokeWidth={4} color={THEME.dark.primary} />
              </View>
              <Text className="flex-1 text-[16px] leading-[23px]">{s}</Text>
            </View>
          ))}
        </View>
      </Panel>
    </View>
  );
}
