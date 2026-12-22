import { MessageSquareText } from 'lucide-react';
import type { CalendarEntryDto, HabitDto } from '@shared/schemas';
import { getEffectiveCount } from '@shared/stats';
import { CounterPips } from '@/components/common/CounterPips';
import { EntryStatusBadge } from '@/components/common/EntryStatusBadge';
import { HabitBadgeIcon } from '@/components/common/HabitBadgeIcon';
import { getSmallCounterTone, HABIT_COLOR_META } from '@/lib/habit-meta';
import { cn } from '@/lib/utils';

type Props = {
  habit: HabitDto;
  entry: CalendarEntryDto | undefined;
};

export function DayDetailHabitCard({ habit, entry }: Props) {
  const colorMeta = HABIT_COLOR_META[habit.color];
  const count = entry ? getEffectiveCount(entry) : null;
  const showPips = habit.habitType === 'small_counter' && count !== null && count > 0;

  return (
    <div
      data-testid="day-detail-habit-card"
      className={cn(
        'rounded-xl border border-l-4 p-3',
        colorMeta.borderAccent,
        entry?.status === 'success' && 'bg-emerald-500/[0.04]',
        entry?.status === 'missed' && 'bg-rose-500/[0.04]',
        entry?.status === 'super_fail' &&
          'border-red-700/40 bg-red-600/[0.09] dark:bg-red-500/[0.12]',
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <HabitBadgeIcon habit={habit} className="h-8 w-8 rounded-lg" iconClassName="h-4 w-4" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{habit.name}</p>
            {habit.archivedAt !== null ? (
              <span className="text-[11px] text-muted-foreground">Archiviert</span>
            ) : null}
          </div>
        </div>
        <EntryStatusBadge habitType={habit.habitType} entry={entry} />
      </div>

      {showPips ? (
        <CounterPips count={count} max={8} tone={getSmallCounterTone(count)} className="mt-2" />
      ) : null}

      {entry?.note ? (
        <div className="mt-2 flex items-start gap-2 rounded-lg bg-muted/50 px-2.5 py-2 text-xs text-muted-foreground">
          <MessageSquareText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
          <p className="whitespace-pre-wrap break-words">{entry.note}</p>
        </div>
      ) : null}
    </div>
  );
}
