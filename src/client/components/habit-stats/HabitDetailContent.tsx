import { useMemo } from 'react';
import type { HabitDto } from '@shared/schemas';
import type { CalendarEntries } from '@/components/history/types';
import { CounterSummary } from './CounterSummary';
import { HabitStreakHero } from './HabitStreakHero';
import { HabitYearHeatmap } from './HabitYearHeatmap';
import { StreakTimeline } from './StreakTimeline';
import { calculateHabitStats } from './use-habit-stats';

type Props = {
  habit: HabitDto;
  year: number;
  /** May span several years so streaks continue across New Year. */
  entriesByDate: CalendarEntries;
  todayKey: string;
  referenceDate: string;
  maxCount: number;
  onSelectDay: (dateKey: string) => void;
};

export function HabitDetailContent({
  habit,
  year,
  entriesByDate,
  todayKey,
  referenceDate,
  maxCount,
  onSelectDay,
}: Props) {
  const stats = useMemo(
    () => calculateHabitStats(habit, entriesByDate, year, referenceDate),
    [habit, entriesByDate, year, referenceDate],
  );

  return (
    <div className="space-y-4" data-testid="habit-detail-content">
      <HabitStreakHero stats={stats} year={year} />
      <HabitYearHeatmap
        habit={habit}
        year={year}
        entriesByDate={entriesByDate}
        todayKey={todayKey}
        referenceDate={referenceDate}
        maxCount={maxCount}
        onSelectDay={onSelectDay}
      />
      {stats.counterSummary ? (
        <CounterSummary
          year={year}
          habitType={habit.habitType}
          summary={stats.counterSummary}
          referenceDate={referenceDate}
          onSelectDay={onSelectDay}
        />
      ) : null}
      <StreakTimeline stats={stats.streaks} color={habit.color} onSelectDay={onSelectDay} />
    </div>
  );
}
