import { useMemo } from 'react';
import type { CalendarEntryDto, HabitDto } from '@shared/schemas';
import {
  calculateHabitCounterSummary,
  calculateHabitSuccessRate,
  calculateHabitWinningStreaks,
  isCounterHabitType,
  shiftDateKey,
  type HabitCounterSummaryDto,
  type HabitSuccessRateDto,
  type HabitWinningStreaksDto,
} from '@shared/stats';

export type HabitStats = {
  streaks: HabitWinningStreaksDto;
  counterSummary: HabitCounterSummaryDto | null;
  rateLast30: HabitSuccessRateDto;
  rateYear: HabitSuccessRateDto;
};

export const RATE_WINDOW_DAYS = 30;

/** Streaks, success rates and counter summary of one habit, up to `referenceDate`. */
export function calculateHabitStats(
  habit: Pick<HabitDto, 'id' | 'habitType'>,
  /** May span several years so streaks continue across New Year. */
  entriesByDate: Record<string, CalendarEntryDto[]>,
  year: number,
  referenceDate: string,
): HabitStats {
  const windowStart = shiftDateKey(referenceDate, -(RATE_WINDOW_DAYS - 1));
  return {
    streaks: calculateHabitWinningStreaks(habit.id, entriesByDate, referenceDate),
    counterSummary: isCounterHabitType(habit.habitType)
      ? calculateHabitCounterSummary(habit.id, year, entriesByDate, referenceDate)
      : null,
    rateLast30: calculateHabitSuccessRate(habit.id, entriesByDate, windowStart, referenceDate),
    rateYear: calculateHabitSuccessRate(habit.id, entriesByDate, `${year}-01-01`, referenceDate),
  };
}

export function useHabitStats(
  habits: HabitDto[],
  entriesByDate: Record<string, CalendarEntryDto[]>,
  year: number,
  referenceDate: string,
): ReadonlyMap<string, HabitStats> {
  return useMemo(
    () =>
      new Map(
        habits.map((habit) => [
          habit.id,
          calculateHabitStats(habit, entriesByDate, year, referenceDate),
        ]),
      ),
    [habits, entriesByDate, year, referenceDate],
  );
}
