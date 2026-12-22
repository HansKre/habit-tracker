import type { HabitDto } from '@shared/schemas';
import type { HabitCounterSummaryDto, HabitWinningStreaksDto } from '@shared/stats';
import { StreakOverviewRow } from './StreakOverviewRow';

type Props = {
  year: number;
  habits: HabitDto[];
  streakByHabitId: ReadonlyMap<string, HabitWinningStreaksDto>;
  counterSummaryByHabitId: ReadonlyMap<string, HabitCounterSummaryDto>;
  onSelectHabit: (habitId: string) => void;
};

export function StreakOverviewTable({
  year,
  habits,
  streakByHabitId,
  counterSummaryByHabitId,
  onSelectHabit,
}: Props) {
  const hasCounterHabits = habits.some((h) => h.habitType !== 'comment');
  const maxLongestOverall = Math.max(
    1,
    ...Array.from(streakByHabitId.values(), (summary) => summary.longestStreak),
  );

  return (
    <div className="mt-4 overflow-x-auto" data-testid="streak-overview-table">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b text-muted-foreground">
            <th className="py-2 pr-3 font-medium">Habit</th>
            <th className="px-3 py-2 text-right font-medium">Aktuell</th>
            <th className="px-3 py-2 text-right font-medium">Rekord</th>
            <th className="px-3 py-2 text-right font-medium">Erfolgstage</th>
            {hasCounterHabits ? (
              <th className="px-3 py-2 text-right font-medium">Zähler ({year})</th>
            ) : null}
            <th className="hidden py-2 pl-3 font-medium sm:table-cell sm:w-44">Rekord-Balken</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {habits.map((habit) => (
            <StreakOverviewRow
              key={habit.id}
              habit={habit}
              summary={streakByHabitId.get(habit.id)}
              counterSummary={counterSummaryByHabitId.get(habit.id)}
              showCounterColumn={hasCounterHabits}
              maxLongestOverall={maxLongestOverall}
              onSelect={() => onSelectHabit(habit.id)}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
