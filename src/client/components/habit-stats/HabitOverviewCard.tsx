import { Link } from '@tanstack/react-router';
import type { HabitDto } from '@shared/schemas';
import type { CalendarEntries } from '@/components/history/types';
import { cn } from '@/lib/utils';
import { CurrentStreakHero } from './CurrentStreakHero';
import { HabitCardHeader } from './HabitCardHeader';
import { HabitWeekHeatmap } from './HabitWeekHeatmap';
import type { HabitStats } from './use-habit-stats';

type Props = {
  habit: HabitDto;
  stats: HabitStats;
  year: number;
  entriesByDate: CalendarEntries;
  todayKey: string;
  referenceDate: string;
  maxCount: number;
};

export function HabitOverviewCard({
  habit,
  stats,
  year,
  entriesByDate,
  todayKey,
  referenceDate,
  maxCount,
}: Props) {
  const isTodayOpen =
    referenceDate === todayKey &&
    !(entriesByDate[todayKey] ?? []).some((entry) => entry.habitId === habit.id);

  return (
    <Link
      to="/history/$habitId"
      params={{ habitId: habit.id }}
      search={{ year }}
      aria-label={`${habit.name}: Details anzeigen`}
      className={cn(
        'group flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-sm transition-all hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        habit.archivedAt !== null && 'opacity-70',
      )}
      data-testid="habit-overview-card"
    >
      <HabitCardHeader habit={habit} />
      <CurrentStreakHero stats={stats} isTodayOpen={isTodayOpen} />
      <HabitWeekHeatmap
        habit={habit}
        entriesByDate={entriesByDate}
        todayKey={todayKey}
        referenceDate={referenceDate}
        maxCount={maxCount}
      />
    </Link>
  );
}
