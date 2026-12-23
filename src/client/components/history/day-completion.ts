import type { CalendarEntryDto, HabitDto } from '@shared/schemas';
import {
  calculateDayCompletion,
  formatLocalDateKeyFromMs,
  isHabitActiveOnDate,
  type DayCompletionDto,
} from '@shared/stats';

export type DayCompletionLevel = 0 | 1 | 2 | 3 | 4;

export type DayCompletion = DayCompletionDto & {
  /** Habits that existed that day or have an entry for it. */
  habitCount: number;
  level: DayCompletionLevel;
};

export function getCompletionLevel(ratio: number): DayCompletionLevel {
  if (ratio >= 1) {
    return 4;
  }
  if (ratio >= 0.75) {
    return 3;
  }
  if (ratio >= 0.5) {
    return 2;
  }
  return ratio > 0 ? 1 : 0;
}

export function getDayCompletion(
  habits: ReadonlyArray<HabitDto>,
  entries: ReadonlyArray<CalendarEntryDto>,
  dateKey: string,
): DayCompletion {
  const entryHabitIds = new Set(entries.map((entry) => entry.habitId));
  const habitIds = new Set(
    habits
      .filter(
        (habit) =>
          entryHabitIds.has(habit.id) ||
          isHabitActiveOnDate(habit, dateKey, formatLocalDateKeyFromMs),
      )
      .map((habit) => habit.id),
  );
  const completion = calculateDayCompletion(entries, habitIds);
  return { ...completion, habitCount: habitIds.size, level: getCompletionLevel(completion.ratio) };
}
