import type { HabitDto } from '@shared/schemas';
import { HABIT_COLOR_META, HABIT_TYPE_META, HabitIconGlyph } from '@/lib/habit-meta';
import { cn } from '@/lib/utils';
import { HabitOptionsMenu } from './HabitOptionsMenu';

type Props = {
  habit: HabitDto;
  onEdit: () => void;
  onArchive: () => void;
};

export function HabitLegendChip({ habit, onEdit, onArchive }: Props) {
  const colorMeta = HABIT_COLOR_META[habit.color];
  return (
    <div
      className="inline-flex items-center gap-1.5 rounded-full border bg-card py-1 pl-2.5 pr-1 text-xs font-medium"
      data-testid="habit-legend-chip"
    >
      <span className={cn('h-2 w-2 rounded-full', colorMeta.swatch)} />
      <HabitIconGlyph icon={habit.icon} className={cn('h-3.5 w-3.5', colorMeta.iconText)} />
      <span>{habit.name}</span>
      {habit.habitType !== 'comment' ? (
        <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
          {HABIT_TYPE_META[habit.habitType].shortLabel}
        </span>
      ) : null}
      <HabitOptionsMenu habitName={habit.name} onEdit={onEdit} onArchive={onArchive} />
    </div>
  );
}
