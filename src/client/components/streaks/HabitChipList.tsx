import type { HabitDto } from '@shared/schemas';
import type { HabitWinningStreaksDto } from '@shared/stats';
import { HabitChip } from './HabitChip';

type Props = {
  habits: HabitDto[];
  streakByHabitId: ReadonlyMap<string, HabitWinningStreaksDto>;
  selectedHabitId: string | null;
  onSelectHabit: (habitId: string | null) => void;
};

export function HabitChipList({ habits, streakByHabitId, selectedHabitId, onSelectHabit }: Props) {
  return (
    <div className="mt-3 flex flex-wrap gap-2" data-testid="habit-chip-list">
      {habits.map((habit) => {
        const isSelected = selectedHabitId === habit.id;
        return (
          <HabitChip
            key={habit.id}
            habit={habit}
            summary={streakByHabitId.get(habit.id)}
            isSelected={isSelected}
            isDimmed={selectedHabitId !== null && !isSelected}
            onToggle={() => onSelectHabit(isSelected ? null : habit.id)}
          />
        );
      })}
    </div>
  );
}
