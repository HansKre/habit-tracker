import type { CalendarEntryDto, HabitDto } from '@shared/schemas';
import { getEffectiveCount } from '@shared/stats';
import { CounterPips } from '@/components/common/CounterPips';
import { EntryStatusDot } from '@/components/common/EntryStatusDot';
import { getCounterTone, getEntryStatusLabel } from '@/lib/entry-status';
import { cn } from '@/lib/utils';

type Props = {
  entry: CalendarEntryDto;
  habit: HabitDto | undefined;
  maxCount: number;
};

export function CalendarTooltipEntry({ entry, habit, maxCount }: Props) {
  const habitType = habit?.habitType ?? 'comment';
  const isCounter = habitType !== 'comment';
  const count = isCounter ? (getEffectiveCount(entry) ?? 0) : 0;
  const tone = getCounterTone(habitType, count, maxCount);

  const labelClass = isCounter
    ? count === 0
      ? 'font-medium text-emerald-600 dark:text-emerald-400'
      : cn('font-semibold', tone?.textClass)
    : entry.status === 'super_fail'
      ? 'font-semibold text-red-600 dark:text-red-400'
      : 'text-muted-foreground';

  return (
    <li className="text-xs" data-testid="calendar-tooltip-entry">
      <div className="flex items-center gap-1.5">
        <EntryStatusDot
          habitType={habitType}
          color={habit?.color ?? 'emerald'}
          entry={entry}
          counterTone={tone}
          sizeClassName="h-2 w-2"
        />
        <span className="font-medium">{habit?.name ?? 'Habit'}</span>
        <span className={labelClass}>· {getEntryStatusLabel(habitType, entry)}</span>
        {habitType === 'small_counter' && count > 0 && tone ? (
          <CounterPips
            count={count}
            max={4}
            tone={tone}
            dotClassName="h-1.5 w-1.5"
            className="gap-0.5"
          />
        ) : null}
      </div>
      {entry.note ? (
        <p className="pl-3.5 text-[11px] text-muted-foreground line-clamp-1">„{entry.note}“</p>
      ) : null}
    </li>
  );
}
