import { useMemo } from 'react';
import { MIN_TRACKING_DATE, MIN_TRACKING_YEAR, type HabitDto } from '@shared/schemas';
import {
  calculateYearDayStats,
  dropEntriesBeforeTrackingStart,
  expandImplicitCounterEntries,
  formatLocalDateKeyFromMs,
  getEffectiveCount,
} from '@shared/stats';
import { useMergedCalendars, useYearCalendar } from '@/lib/queries';

/** Calendar data for one year plus derived lookups and cross-year streak entries. */
export function useHistoryData(selectedYear: number, todayKey: string) {
  const query = useYearCalendar(selectedYear);
  const { data } = query;

  const habits = useMemo(() => data?.habits ?? [], [data]);

  const entriesByDate = useMemo(
    () =>
      expandImplicitCounterEntries(
        habits,
        dropEntriesBeforeTrackingStart(habits, data?.entriesByDate ?? {}),
        `${selectedYear}-01-01`,
        `${selectedYear}-12-31`,
        todayKey,
        formatLocalDateKeyFromMs,
      ),
    [habits, data, selectedYear, todayKey],
  );

  const streakYears = useMemo(
    () =>
      Array.from(
        { length: selectedYear - MIN_TRACKING_YEAR + 1 },
        (_, idx) => MIN_TRACKING_YEAR + idx,
      ),
    [selectedYear],
  );
  const mergedCalendars = useMergedCalendars(streakYears);

  // Streaks span all years up to the selected one so they don't reset on Jan 1.
  const streakEntriesByDate = useMemo(() => {
    if (!mergedCalendars.isComplete) {
      return entriesByDate;
    }
    return expandImplicitCounterEntries(
      mergedCalendars.habits,
      dropEntriesBeforeTrackingStart(mergedCalendars.habits, mergedCalendars.entriesByDate),
      MIN_TRACKING_DATE,
      `${selectedYear}-12-31`,
      todayKey,
      formatLocalDateKeyFromMs,
    );
  }, [mergedCalendars, entriesByDate, selectedYear, todayKey]);

  const habitById = useMemo(
    () => new Map<string, HabitDto>(habits.map((habit) => [habit.id, habit])),
    [habits],
  );

  const maxCountByHabitId = useMemo(() => {
    const map = new Map<string, number>();
    for (const entries of Object.values(entriesByDate)) {
      for (const entry of entries) {
        const count = getEffectiveCount(entry);
        if (count !== null && count > (map.get(entry.habitId) ?? 0)) {
          map.set(entry.habitId, count);
        }
      }
    }
    return map;
  }, [entriesByDate]);

  const yearStats = useMemo(() => {
    const activeHabitIds = new Set(habits.filter((h) => h.archivedAt === null).map((h) => h.id));
    return calculateYearDayStats(selectedYear, todayKey, entriesByDate, activeHabitIds);
  }, [habits, selectedYear, todayKey, entriesByDate]);

  return {
    query,
    habits,
    entriesByDate,
    streakEntriesByDate,
    habitById,
    maxCountByHabitId,
    yearStats,
  };
}
