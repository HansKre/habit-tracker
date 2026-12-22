import { useMemo } from 'react';
import { MIN_TRACKING_DATE, type HabitDto } from '@shared/schemas';
import { buildMonthDateKeys, getMonthWeekdayOffsetMondayFirst } from '@shared/stats';
import { Card, CardContent } from '@/components/ui/card';
import { CalendarDayCell } from './CalendarDayCell';
import { MonthCalendarHeader } from './MonthCalendarHeader';
import { OutOfRangeDayCell } from './OutOfRangeDayCell';
import type { CalendarEntries, CalendarLookup } from './types';
import { WeekdayHeader } from './WeekdayHeader';

type Props = CalendarLookup & {
  year: number;
  monthIndex0: number;
  todayKey: string;
  habits: HabitDto[];
  entriesByDate: CalendarEntries;
  highlightedHabitId: string | null;
  onSelectDay: (dateKey: string) => void;
};

export function MonthCalendarCard({
  year,
  monthIndex0,
  todayKey,
  habits,
  habitById,
  maxCountByHabitId,
  entriesByDate,
  highlightedHabitId,
  onSelectDay,
}: Props) {
  const monthDays = useMemo(() => buildMonthDateKeys(year, monthIndex0), [year, monthIndex0]);
  const offset = getMonthWeekdayOffsetMondayFirst(year, monthIndex0);
  const habitOrderIndex = useMemo(
    () => new Map(habits.map((habit, idx) => [habit.id, idx])),
    [habits],
  );
  const isInRange = (dateKey: string) => dateKey >= MIN_TRACKING_DATE && dateKey <= todayKey;

  const elapsedDays = monthDays.filter(isInRange);
  const trackedCount = elapsedDays.filter((d) => (entriesByDate[d]?.length ?? 0) > 0).length;
  const highlightedHabit = highlightedHabitId ? (habitById.get(highlightedHabitId) ?? null) : null;

  function sortedEntries(dateKey: string) {
    const order = (habitId: string) => habitOrderIndex.get(habitId) ?? Number.MAX_SAFE_INTEGER;
    return [...(entriesByDate[dateKey] ?? [])].sort((a, b) => order(a.habitId) - order(b.habitId));
  }

  return (
    <Card data-testid="month-calendar-card">
      <MonthCalendarHeader
        monthIndex0={monthIndex0}
        elapsed={elapsedDays.length}
        tracked={trackedCount}
      />
      <CardContent className="pb-4">
        <WeekdayHeader />
        <div className="grid grid-cols-7 gap-1" data-testid="month-calendar-grid">
          {Array.from({ length: offset }).map((_, idx) => (
            <div key={`pad-${idx}`} aria-hidden="true" />
          ))}
          {monthDays.map((dateKey) =>
            isInRange(dateKey) ? (
              <CalendarDayCell
                key={dateKey}
                dateKey={dateKey}
                isToday={dateKey === todayKey}
                entries={sortedEntries(dateKey)}
                highlightedHabit={highlightedHabit}
                habitById={habitById}
                maxCountByHabitId={maxCountByHabitId}
                onSelect={() => onSelectDay(dateKey)}
              />
            ) : (
              <OutOfRangeDayCell key={dateKey} dateKey={dateKey} />
            ),
          )}
        </div>
      </CardContent>
    </Card>
  );
}
