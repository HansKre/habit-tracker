import { Flame, Trophy } from 'lucide-react';
import type { HabitWinningStreaksDto } from '@shared/stats';
import { cn } from '@/lib/utils';

type Props = { summary: HabitWinningStreaksDto };

export function StreakCountPill({ summary }: Props) {
  const isActive = summary.currentStreak > 0;
  const Icon = isActive ? Flame : Trophy;
  return (
    <span
      className="inline-flex items-center gap-0.5 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground tabular-nums"
      data-testid="streak-count-pill"
    >
      <Icon
        className={cn('h-2.5 w-2.5', isActive ? 'text-amber-500' : 'text-primary')}
        aria-hidden="true"
      />
      {isActive ? summary.currentStreak : summary.longestStreak}
    </span>
  );
}
