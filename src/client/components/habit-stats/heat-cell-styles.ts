import type { HabitColor, HabitType } from '@shared/schemas';
import type { HabitDayState } from '@/lib/habit-day-state';
import { getLargeCounterHeatLevel, HABIT_COLOR_META } from '@/lib/habit-meta';

export const MISSED_CELL_CLASS = 'bg-muted-foreground/25';
export const SUPER_FAIL_CELL_CLASS = 'bg-red-600 dark:bg-red-500';
/** Counter fails are misses too: neutral, darker the higher the count. */
export const COUNTER_FAIL_CELL_CLASSES: Record<1 | 2 | 3 | 4, string> = {
  1: 'bg-muted-foreground/25',
  2: 'bg-muted-foreground/45',
  3: 'bg-muted-foreground/65',
  4: 'bg-muted-foreground/90',
};

export function getCounterFailLevel(habitType: HabitType, count: number, maxCount: number) {
  if (habitType === 'large_counter') {
    return getLargeCounterHeatLevel(count, maxCount);
  }
  return Math.min(4, Math.max(1, count)) as 1 | 2 | 3 | 4;
}

export const UNTRACKED_CELL_CLASS = 'border border-dashed border-muted-foreground/35 bg-muted/50';

/** Background class of a heatmap cell for one habit-day. */
export function getHeatCellClass(
  state: HabitDayState,
  color: HabitColor,
  habitType: HabitType,
  maxCount: number,
): string {
  switch (state.kind) {
    case 'success':
      return HABIT_COLOR_META[color].swatch;
    case 'missed':
      return MISSED_CELL_CLASS;
    case 'super_fail':
      return SUPER_FAIL_CELL_CLASS;
    case 'counter':
      return COUNTER_FAIL_CELL_CLASSES[getCounterFailLevel(habitType, state.count, maxCount)];
    case 'untracked':
      return UNTRACKED_CELL_CLASS;
    case 'inactive':
    case 'future':
      return 'bg-transparent';
  }
}
