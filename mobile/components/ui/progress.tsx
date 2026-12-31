import { Bar } from '@/components/bar';

/** Progress in percent, as the app's bar. */
export function Progress({ value, className }: { value: number; className?: string }) {
  return <Bar value={value / 100} height={10} className={className} />;
}
