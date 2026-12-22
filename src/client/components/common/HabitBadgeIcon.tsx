import type { HabitDto } from '@shared/schemas';
import { HABIT_COLOR_META, HabitIconGlyph } from '@/lib/habit-meta';
import { cn } from '@/lib/utils';

type Props = {
  habit: Pick<HabitDto, 'icon' | 'color'>;
  className?: string;
  iconClassName?: string;
};

/** Habit icon on its colored square background. */
export function HabitBadgeIcon({ habit, className, iconClassName }: Props) {
  const colorMeta = HABIT_COLOR_META[habit.color];
  return (
    <span
      data-testid="habit-badge-icon"
      className={cn(
        'flex h-6 w-6 shrink-0 items-center justify-center rounded-md',
        colorMeta.iconBg,
        colorMeta.iconText,
        className,
      )}
    >
      <HabitIconGlyph icon={habit.icon} className={iconClassName ?? 'h-3.5 w-3.5'} />
    </span>
  );
}
