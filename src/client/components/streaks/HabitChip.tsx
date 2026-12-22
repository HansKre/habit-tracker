import type { HabitDto } from '@shared/schemas';
import type { HabitWinningStreaksDto } from '@shared/stats';
import { HABIT_COLOR_META, HabitIconGlyph } from '@/lib/habit-meta';
import { cn } from '@/lib/utils';
import { StreakCountPill } from './StreakCountPill';

type Props = {
  habit: HabitDto;
  summary: HabitWinningStreaksDto | undefined;
  isSelected: boolean;
  isDimmed: boolean;
  onToggle: () => void;
};

export function HabitChip({ habit, summary, isSelected, isDimmed, onToggle }: Props) {
  const colorMeta = HABIT_COLOR_META[habit.color];
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={isSelected}
      data-testid="habit-chip"
      className={cn(
        'inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium transition-all',
        isSelected
          ? 'border-primary bg-primary/10 text-foreground ring-2 ring-primary/25'
          : isDimmed
            ? 'border-border bg-card opacity-55 hover:opacity-100'
            : 'border-border bg-card hover:bg-accent',
      )}
    >
      <span className={cn('h-2.5 w-2.5 rounded-full', colorMeta.swatch)} />
      <HabitIconGlyph icon={habit.icon} className={cn('h-3.5 w-3.5', colorMeta.iconText)} />
      <span>{habit.name}</span>
      {summary && summary.longestStreak > 0 ? <StreakCountPill summary={summary} /> : null}
    </button>
  );
}
