import type { HabitType } from '@shared/schemas';
import type { HabitDayState } from '@/lib/habit-day-state';
import { getLargeCounterHeatLevel } from '@/lib/habit-meta';

/** Success is always green, independent of the habit's own color. */
export const SUCCESS_CELL_CLASS = 'bg-emerald-500';
export const MISSED_CELL_CLASS = 'bg-red-500/80';
/** Red with dark diagonal hatching so super fails stand out from plain fails. */
export const SUPER_FAIL_CELL_CLASS =
  'bg-red-600 bg-[repeating-linear-gradient(135deg,rgb(69_10_10/0.85)_0_2px,transparent_2px_5px)]';
/** Counter fails are misses too: red, more intense the higher the count. */
export const COUNTER_FAIL_CELL_CLASSES: Record<1 | 2 | 3 | 4, string> = {
  1: 'bg-red-500/35',
  2: 'bg-red-500/55',
  3: 'bg-red-500/80',
  4: 'bg-red-600',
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
  habitType: HabitType,
  maxCount: number,
): string {
  switch (state.kind) {
    case 'success':
      return SUCCESS_CELL_CLASS;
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
