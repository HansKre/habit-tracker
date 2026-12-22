import type { HabitType } from '@shared/schemas';
import { formatCompactCount, type CounterTone } from '@/lib/habit-meta';
import { cn } from '@/lib/utils';
import { UntrackedDayMarker } from './UntrackedDayMarker';

type Props = {
  habitType: HabitType;
  value: number | null;
  tone: CounterTone | null;
  isUntracked: boolean;
};

/** Cell content when a counter habit is highlighted: its value, or a placeholder. */
export function HighlightedCounterValue({ habitType, value, tone, isUntracked }: Props) {
  if (value !== null && tone) {
    return (
      <span
        className={cn('text-[11px] font-bold leading-none tabular-nums', tone.textClass)}
        data-testid="highlighted-counter-value"
      >
        {value === 0 ? '0' : habitType === 'small_counter' ? value : formatCompactCount(value)}
      </span>
    );
  }
  if (isUntracked) {
    return <UntrackedDayMarker />;
  }
  return <span className="text-[10px] leading-none text-muted-foreground/40">·</span>;
}
