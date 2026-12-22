import { useMemo } from 'react';
import type { CalendarEntryDto, HabitDto } from '@shared/schemas';
import {
  calculateHabitCounterSummary,
  calculateHabitWinningStreaks,
  isCounterHabitType,
  type HabitCounterSummaryDto,
  type HabitWinningStreaksDto,
} from '@shared/stats';
import { Card } from '@/components/ui/card';
import { HabitChipList } from './HabitChipList';
import { HabitStreakDetail } from './HabitStreakDetail';
import { StreakOverviewTable } from './StreakOverviewTable';
import { WinningStreaksHeader } from './WinningStreaksHeader';

type Props = {
  year: number;
  habits: HabitDto[];
  /** May span several years so streaks continue across New Year. */
  entriesByDate: Record<string, CalendarEntryDto[]>;
  referenceDate: string;
  selectedHabitId: string | null;
  onSelectHabit: (habitId: string | null) => void;
  onSelectDay: (dateKey: string) => void;
};

export function WinningStreaksPanel({
  year,
  habits,
  entriesByDate,
  referenceDate,
  selectedHabitId,
  onSelectHabit,
  onSelectDay,
}: Props) {
  const streakByHabitId = useMemo(() => {
    const map = new Map<string, HabitWinningStreaksDto>();
    for (const habit of habits) {
      map.set(habit.id, calculateHabitWinningStreaks(habit.id, entriesByDate, referenceDate));
    }
    return map;
  }, [habits, entriesByDate, referenceDate]);

  const counterSummaryByHabitId = useMemo(() => {
    const map = new Map<string, HabitCounterSummaryDto>();
    for (const habit of habits) {
      if (isCounterHabitType(habit.habitType)) {
        map.set(
          habit.id,
          calculateHabitCounterSummary(habit.id, year, entriesByDate, referenceDate),
        );
      }
    }
    return map;
  }, [habits, year, entriesByDate, referenceDate]);

  const selectedHabit = habits.find((h) => h.id === selectedHabitId) ?? null;
  const selectedStats = selectedHabit ? streakByHabitId.get(selectedHabit.id) : undefined;

  return (
    <Card className="p-4 sm:p-5" data-testid="winning-streaks-panel">
      <WinningStreaksHeader
        showReset={selectedHabit !== null}
        onReset={() => onSelectHabit(null)}
      />

      {habits.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">
          Noch keine Habits angelegt. Lege auf der Tage-Seite deinen ersten Habit an.
        </p>
      ) : (
        <>
          <HabitChipList
            habits={habits}
            streakByHabitId={streakByHabitId}
            selectedHabitId={selectedHabitId}
            onSelectHabit={onSelectHabit}
          />
          {selectedHabit && selectedStats ? (
            <HabitStreakDetail
              year={year}
              habit={selectedHabit}
              stats={selectedStats}
              counterSummary={counterSummaryByHabitId.get(selectedHabit.id) ?? null}
              referenceDate={referenceDate}
              onSelectDay={onSelectDay}
            />
          ) : (
            <StreakOverviewTable
              year={year}
              habits={habits}
              streakByHabitId={streakByHabitId}
              counterSummaryByHabitId={counterSummaryByHabitId}
              onSelectHabit={onSelectHabit}
            />
          )}
        </>
      )}
    </Card>
  );
}
