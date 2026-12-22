import type { HabitColor, HabitType } from '@shared/schemas';
import { getEffectiveCount } from '@shared/stats';
import type { StatusEntry } from '@/lib/entry-status';
import { HABIT_COLOR_META, type CounterTone } from '@/lib/habit-meta';
import { cn } from '@/lib/utils';

type Props = {
  habitType: HabitType;
  color: HabitColor;
  entry: StatusEntry;
  /** Required for counters > 0 to color the square. */
  counterTone: CounterTone | null;
  sizeClassName?: string;
  dimmed?: boolean;
};

/**
 * Filled dot = success (or 0), hollow ring = missed, diamond with red ring = super fail,
 * square in heat color = counter > 0.
 */
export function EntryStatusDot({
  habitType,
  color,
  entry,
  counterTone,
  sizeClassName = 'h-1.5 w-1.5',
  dimmed = false,
}: Props) {
  const colorMeta = HABIT_COLOR_META[color];
  const isCounter = habitType !== 'comment';
  const count = isCounter ? (getEffectiveCount(entry) ?? 0) : 0;

  const shapeClass = isCounter
    ? count === 0
      ? cn('rounded-full', colorMeta.swatch)
      : cn('rounded-[2px]', counterTone?.dotClass)
    : entry.status === 'success'
      ? cn('rounded-full', colorMeta.swatch)
      : entry.status === 'super_fail'
        ? cn(
            'rotate-45 rounded-[1px] ring-[1.5px] ring-red-600 dark:ring-red-400',
            colorMeta.swatch,
          )
        : cn('rounded-full border-[1.5px] bg-background', colorMeta.dotBorder);

  return (
    <span
      data-testid="entry-status-dot"
      className={cn(
        'shrink-0 transition-opacity',
        sizeClassName,
        shapeClass,
        dimmed && 'opacity-20',
      )}
    />
  );
}
