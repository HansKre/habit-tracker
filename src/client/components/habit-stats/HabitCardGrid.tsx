import type { HabitDto } from '@shared/schemas';
import type { CalendarEntries } from '@/components/history/types';
import { HabitOverviewCard } from './HabitOverviewCard';
import type { HabitStats } from './use-habit-stats';

export type HabitCardGridProps = {
  statsByHabitId: ReadonlyMap<string, HabitStats>;
  maxCountByHabitId: ReadonlyMap<string, number>;
  year: number;
  entriesByDate: CalendarEntries;
  todayKey: string;
  referenceDate: string;
};

type Props = HabitCardGridProps & {
  habits: HabitDto[];
};

export function HabitCardGrid({ habits, statsByHabitId, maxCountByHabitId, ...rest }: Props) {
  return (
    <div
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      data-testid="habit-card-grid"
    >
      {habits.map((habit) => {
        const stats = statsByHabitId.get(habit.id);
        return stats ? (
          <HabitOverviewCard
            key={habit.id}
            habit={habit}
            stats={stats}
            maxCount={maxCountByHabitId.get(habit.id) ?? 1}
            {...rest}
          />
        ) : null;
      })}
    </div>
  );
}
