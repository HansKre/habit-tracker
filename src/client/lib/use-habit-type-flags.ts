import { useMemo } from 'react';
import type { HabitDto } from '@shared/schemas';

export type HabitTypeFlags = {
  hasCommentHabit: boolean;
  hasSmallCounterHabit: boolean;
  hasLargeCounterHabit: boolean;
};

export function useHabitTypeFlags(
  habits: ReadonlyArray<Pick<HabitDto, 'habitType'>>,
): HabitTypeFlags {
  return useMemo(
    () => ({
      hasCommentHabit: habits.some((h) => h.habitType === 'comment'),
      hasSmallCounterHabit: habits.some((h) => h.habitType === 'small_counter'),
      hasLargeCounterHabit: habits.some((h) => h.habitType === 'large_counter'),
    }),
    [habits],
  );
}
