import { useMemo } from 'react';
import type { HabitDto } from '@shared/schemas';
import { isCounterHabitType } from '@shared/stats';
import { useHabitTypeFlags } from '@/lib/use-habit-type-flags';
import { CalendarLegend } from './CalendarLegend';
import { CounterHeatLegend } from './CounterHeatLegend';
import { MonthCalendarCard } from './MonthCalendarCard';
import type { CalendarEntries, CalendarLookup } from './types';

type Props = CalendarLookup & {
  year: number;
  todayKey: string;
  habits: HabitDto[];
  entriesByDate: CalendarEntries;
  highlightedHabitId: string | null;
  onSelectDay: (dateKey: string) => void;
};

const MONTHS_DESC = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0] as const;

export function YearCalendarGrid({
  year,
  todayKey,
  habits,
  habitById,
  maxCountByHabitId,
  entriesByDate,
  highlightedHabitId,
  onSelectDay,
}: Props) {
  const flags = useHabitTypeFlags(habits);
  const highlightedHabit = highlightedHabitId ? habitById.get(highlightedHabitId) : undefined;

  const visibleMonthIndices = useMemo(() => {
    const started = MONTHS_DESC.filter(
      (monthIdx) => `${year}-${String(monthIdx + 1).padStart(2, '0')}-01` <= todayKey,
    );
    return started.length > 0 ? started : MONTHS_DESC;
  }, [year, todayKey]);

  return (
    <div className="space-y-3" data-testid="year-calendar-grid">
      {highlightedHabit && isCounterHabitType(highlightedHabit.habitType) ? (
        <CounterHeatLegend habitType={highlightedHabit.habitType} />
      ) : (
        <CalendarLegend
          flags={flags}
          showCommentMarkers={flags.hasCommentHabit || habits.length === 0}
        />
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visibleMonthIndices.map((monthIndex0) => (
          <MonthCalendarCard
            key={monthIndex0}
            year={year}
            monthIndex0={monthIndex0}
            todayKey={todayKey}
            habits={habits}
            habitById={habitById}
            maxCountByHabitId={maxCountByHabitId}
            entriesByDate={entriesByDate}
            highlightedHabitId={highlightedHabitId}
            onSelectDay={onSelectDay}
          />
        ))}
      </div>
    </div>
  );
}
