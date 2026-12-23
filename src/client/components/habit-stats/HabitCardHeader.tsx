import { ChevronRight } from 'lucide-react';
import type { HabitDto } from '@shared/schemas';
import { HabitBadgeIcon } from '@/components/common/HabitBadgeIcon';
import { HABIT_TYPE_META } from '@/lib/habit-meta';

type Props = {
  habit: HabitDto;
};

export function HabitCardHeader({ habit }: Props) {
  return (
    <div className="flex items-center gap-2" data-testid="habit-card-header">
      <HabitBadgeIcon habit={habit} className="h-7 w-7" iconClassName="h-4 w-4" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{habit.name}</p>
        {habit.habitType !== 'comment' ? (
          <p className="text-[10px] text-muted-foreground">
            {HABIT_TYPE_META[habit.habitType].shortLabel}
          </p>
        ) : null}
      </div>
      <ChevronRight
        className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
        aria-hidden="true"
      />
    </div>
  );
}
