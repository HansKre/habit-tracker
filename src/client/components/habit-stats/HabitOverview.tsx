import { ListChecks } from 'lucide-react';
import type { HabitDto } from '@shared/schemas';
import { EmptyState } from '@/components/ui/empty-state';
import { ArchivedHabitsSection } from './ArchivedHabitsSection';
import { HabitCardGrid, type HabitCardGridProps } from './HabitCardGrid';
import { OverviewLegend } from './OverviewLegend';

type Props = HabitCardGridProps & {
  habits: HabitDto[];
};

export function HabitOverview({ habits, ...gridProps }: Props) {
  const activeHabits = habits.filter((habit) => habit.archivedAt === null);
  const archivedHabits = habits.filter((habit) => habit.archivedAt !== null);

  if (habits.length === 0) {
    return (
      <EmptyState
        icon={ListChecks}
        title="Noch keine Habits"
        description="Lege auf der Tage-Seite deinen ersten Habit an – hier siehst du dann Serien und Verlauf."
      />
    );
  }

  return (
    <div className="space-y-4" data-testid="habit-overview">
      <OverviewLegend />
      <HabitCardGrid habits={activeHabits} {...gridProps} />
      {archivedHabits.length > 0 ? (
        <ArchivedHabitsSection habits={archivedHabits} {...gridProps} />
      ) : null}
    </div>
  );
}
