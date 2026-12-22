import { useMemo, useState } from 'react';
import type { HabitDto } from '@shared/schemas';
import type { HabitCounterSummaryDto, HabitWinningStreaksDto } from '@shared/stats';
import { SegmentedToggle } from '@/components/common/SegmentedToggle';
import { CounterSummary } from './CounterSummary';
import { StreakList } from './StreakList';
import { StreakStatTiles } from './StreakStatTiles';
import { StreakTable } from './StreakTable';

type StreakSort = 'longest' | 'newest';

type Props = {
  year: number;
  habit: HabitDto;
  stats: HabitWinningStreaksDto;
  counterSummary: HabitCounterSummaryDto | null;
  referenceDate: string;
  onSelectDay: (dateKey: string) => void;
};

const SORT_OPTIONS = [
  { value: 'longest', label: 'Längste zuerst' },
  { value: 'newest', label: 'Neueste zuerst' },
] as const;

export function HabitStreakDetail({
  year,
  habit,
  stats,
  counterSummary,
  referenceDate,
  onSelectDay,
}: Props) {
  const [sortBy, setSortBy] = useState<StreakSort>('longest');

  const sortedStreaks = useMemo(() => {
    const list = [...stats.streaks];
    if (sortBy === 'longest') {
      list.sort((a, b) => b.length - a.length || b.endDate.localeCompare(a.endDate));
    } else {
      list.sort((a, b) => b.endDate.localeCompare(a.endDate));
    }
    return list;
  }, [stats, sortBy]);

  return (
    <div className="mt-4 space-y-4 border-t pt-4" data-testid="habit-streak-detail">
      {counterSummary ? (
        <CounterSummary
          year={year}
          habitType={habit.habitType}
          summary={counterSummary}
          referenceDate={referenceDate}
          onSelectDay={onSelectDay}
        />
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <StreakStatTiles stats={stats} />
        {sortedStreaks.length > 1 ? (
          <SegmentedToggle
            value={sortBy}
            options={SORT_OPTIONS}
            onChange={setSortBy}
            ariaLabel="Serien sortieren"
          />
        ) : null}
      </div>

      {sortedStreaks.length === 0 ? (
        <p className="rounded-xl border border-dashed py-6 text-center text-sm text-muted-foreground">
          Für diesen Habit wurden in diesem Zeitraum noch keine Erfolge erfasst.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <StreakList
            streaks={sortedStreaks}
            longestStreak={stats.longestStreak}
            color={habit.color}
            onSelectDay={onSelectDay}
          />
          <StreakTable streaks={sortedStreaks} onSelectDay={onSelectDay} />
        </div>
      )}
    </div>
  );
}
