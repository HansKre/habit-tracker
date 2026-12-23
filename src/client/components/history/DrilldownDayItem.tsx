import { ChevronRight } from 'lucide-react';
import type { HabitDto } from '@shared/schemas';
import type { HabitDayRefDto } from '@shared/stats';
import { HabitBadgeIcon } from '@/components/common/HabitBadgeIcon';
import { formatDayLabel } from '@/lib/date-format';

type Props = {
  day: HabitDayRefDto;
  habitById: ReadonlyMap<string, HabitDto>;
  onSelect: () => void;
};

export function DrilldownDayItem({ day, habitById, onSelect }: Props) {
  const habits = day.habitIds.flatMap((id) => {
    const habit = habitById.get(id);
    return habit ? [habit] : [];
  });
  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      data-testid="drilldown-day-item"
    >
      <span className="flex-1 font-medium tabular-nums">{formatDayLabel(day.date)}</span>
      <span className="flex flex-wrap justify-end gap-1" data-testid="drilldown-day-habits">
        {habits.map((habit) => (
          <HabitBadgeIcon
            key={habit.id}
            habit={habit}
            className="h-5 w-5"
            iconClassName="h-3 w-3"
          />
        ))}
      </span>
      <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
    </button>
  );
}
