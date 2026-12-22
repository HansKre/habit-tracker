import type { DayFeedItemDto, HabitDto } from '@shared/schemas';
import { formatLocalDateKeyFromMs, isImplicitCounterSuccessDate } from '@shared/stats';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { DayRowHeader } from './DayRowHeader';
import { HabitDayTile } from './HabitDayTile';
import type { DayEntryHandlers } from './types';

type Props = DayEntryHandlers & {
  day: DayFeedItemDto;
  habits: HabitDto[];
  todayKey: string;
  yesterdayKey: string;
};

export function DayRow({ day, habits, todayKey, yesterdayKey, ...handlers }: Props) {
  const entriesList = Object.values(day.entries);
  const hasAnyEntry =
    entriesList.length > 0 ||
    habits.some((habit) =>
      isImplicitCounterSuccessDate(habit, day.date, todayKey, formatLocalDateKeyFromMs),
    );
  const hasSuperFail = entriesList.some((entry) => entry.status === 'super_fail');
  const isToday = day.date === todayKey;

  return (
    <Card
      data-testid="day-row"
      className={cn(
        'p-3.5 transition-colors sm:p-4',
        !hasAnyEntry && 'border-dashed border-amber-500/70 bg-amber-500/[0.04]',
        hasSuperFail && 'border-red-500/45',
        isToday && 'ring-1 ring-primary/35',
      )}
    >
      <DayRowHeader
        date={day.date}
        isToday={isToday}
        isYesterday={day.date === yesterdayKey}
        isUntracked={!hasAnyEntry}
      />

      <div
        className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3"
        data-testid="day-row-tiles"
      >
        {habits.map((habit) => (
          <HabitDayTile
            key={`${habit.id}-${day.date}`}
            habit={habit}
            date={day.date}
            todayKey={todayKey}
            entry={day.entries[habit.id]}
            {...handlers}
          />
        ))}
      </div>
    </Card>
  );
}
