import { Flame } from 'lucide-react';
import { cn } from '@/lib/utils';
import { HeroSideStat } from './HeroSideStat';
import type { HabitStats } from './use-habit-stats';
import { RATE_WINDOW_DAYS } from './use-habit-stats';

type Props = {
  stats: HabitStats;
  /** Today has no entry yet although the streak is still alive. */
  isTodayOpen: boolean;
};

export function CurrentStreakHero({ stats, isTodayOpen }: Props) {
  const { currentStreak, longestStreak } = stats.streaks;
  const isActive = currentStreak > 0;
  const { rate, trackedDays } = stats.rateLast30;

  return (
    <div className="flex items-end justify-between gap-3" data-testid="current-streak-hero">
      <div>
        <div className="flex items-center gap-1.5">
          <Flame
            className={cn('h-6 w-6', isActive ? 'text-amber-500' : 'text-muted-foreground/40')}
            aria-hidden="true"
          />
          <span
            className={cn(
              'text-3xl font-bold leading-none tracking-tight tabular-nums',
              !isActive && 'text-muted-foreground/60',
            )}
          >
            {currentStreak}
          </span>
          <span className="self-end pb-0.5 text-xs text-muted-foreground">
            {currentStreak === 1 ? 'Tag' : 'Tage'} Serie
          </span>
        </div>
        <p className="mt-1 h-4 text-[11px] text-muted-foreground">
          {isActive && isTodayOpen ? 'Heute noch offen' : !isActive ? 'Keine aktive Serie' : ''}
        </p>
      </div>
      <div className="flex gap-4 text-right">
        <HeroSideStat label="Rekord" value={String(longestStreak)} />
        <HeroSideStat
          label={`${RATE_WINDOW_DAYS} Tage`}
          value={trackedDays > 0 ? `${rate} %` : '–'}
        />
      </div>
    </div>
  );
}
