import { Segmented } from '@/components/segmented';
import { LEVEL_ORDER, LEVELS, type Level } from '@lib/levels';
import * as React from 'react';

const OPTIONS = LEVEL_ORDER.map((l) => ({ key: l, label: LEVELS[l].name }));

/** The three levels side by side. */
export function LevelSegment({ value, onChange }: { value: Level; onChange: (l: Level) => void }) {
  return <Segmented options={OPTIONS} value={value} onChange={onChange} label="Your level" />;
}
