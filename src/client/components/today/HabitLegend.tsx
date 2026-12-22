import type { HabitDto } from '@shared/schemas';
import { useHabitTypeFlags } from '@/lib/use-habit-type-flags';
import { ControlsLegend } from './ControlsLegend';
import { HabitLegendChip } from './HabitLegendChip';

type Props = {
  habits: HabitDto[];
  onEditHabit: (habit: HabitDto) => void;
  onArchiveHabit: (habitId: string) => void;
};

export function HabitLegend({ habits, onEditHabit, onArchiveHabit }: Props) {
  const flags = useHabitTypeFlags(habits);
  return (
    <div className="space-y-2" data-testid="habit-legend">
      <div className="flex flex-wrap items-center gap-2" data-testid="habit-legend-chips">
        {habits.map((habit) => (
          <HabitLegendChip
            key={habit.id}
            habit={habit}
            onEdit={() => onEditHabit(habit)}
            onArchive={() => onArchiveHabit(habit.id)}
          />
        ))}
      </div>
      <ControlsLegend flags={flags} />
    </div>
  );
}
