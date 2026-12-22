import type { HabitColor } from '@shared/schemas';
import type { WinningStreakDto } from '@shared/stats';
import { HABIT_COLOR_META } from '@/lib/habit-meta';
import { StreakListItem } from './StreakListItem';

type Props = {
  streaks: WinningStreakDto[];
  longestStreak: number;
  color: HabitColor;
  onSelectDay: (dateKey: string) => void;
};

export function StreakList({ streaks, longestStreak, color, onSelectDay }: Props) {
  const maxLen = Math.max(1, longestStreak);
  const swatchClass = HABIT_COLOR_META[color].swatch;
  return (
    <div className="space-y-2 rounded-xl border bg-muted/20 p-3" data-testid="streak-list">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Visuelle Ansicht
      </p>
      <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
        {streaks.map((streak) => (
          <StreakListItem
            key={`${streak.startDate}-${streak.endDate}`}
            streak={streak}
            barWidth={Math.max(8, Math.round((streak.length / maxLen) * 100))}
            swatchClass={swatchClass}
            onSelect={() => onSelectDay(streak.endDate)}
          />
        ))}
      </div>
    </div>
  );
}
