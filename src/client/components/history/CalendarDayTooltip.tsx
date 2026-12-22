import type { CalendarEntryDto } from '@shared/schemas';
import { TooltipContent } from '@/components/ui/tooltip';
import { formatShortDate } from '@/lib/date-format';
import { CalendarTooltipEntry } from './CalendarTooltipEntry';
import type { CalendarLookup } from './types';

type Props = CalendarLookup & {
  dateKey: string;
  entries: CalendarEntryDto[];
};

export function CalendarDayTooltip({ dateKey, entries, habitById, maxCountByHabitId }: Props) {
  return (
    <TooltipContent className="max-w-xs space-y-1.5 p-2.5" data-testid="calendar-day-tooltip">
      <p className="text-xs font-semibold">{formatShortDate(dateKey)}</p>
      {entries.length === 0 ? (
        <p className="text-xs text-amber-600 dark:text-amber-400">Keine Habits erfasst</p>
      ) : (
        <ul className="space-y-1">
          {entries.map((entry) => (
            <CalendarTooltipEntry
              key={entry.habitId}
              entry={entry}
              habit={habitById.get(entry.habitId)}
              maxCount={maxCountByHabitId.get(entry.habitId) ?? 1}
            />
          ))}
        </ul>
      )}
    </TooltipContent>
  );
}
