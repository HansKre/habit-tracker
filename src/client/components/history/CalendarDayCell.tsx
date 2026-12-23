import type { CalendarEntryDto } from '@shared/schemas';
import { Tooltip, TooltipTrigger } from '@/components/ui/tooltip';
import { formatShortDate } from '@/lib/date-format';
import { cn } from '@/lib/utils';
import { CalendarDayTooltip } from './CalendarDayTooltip';
import {
  COMPLETION_LEVEL_CLASSES,
  SUPER_FAIL_DAY_CLASS,
  UNTRACKED_DAY_CLASS,
} from './day-cell-styles';
import type { DayCompletion } from './day-completion';
import type { CalendarLookup } from './types';

type Props = CalendarLookup & {
  dateKey: string;
  isToday: boolean;
  /** Sorted in habit order. */
  entries: CalendarEntryDto[];
  completion: DayCompletion;
  onSelect: () => void;
};

function getAriaLabel(dateKey: string, isUntracked: boolean, completion: DayCompletion): string {
  const summary = isUntracked
    ? 'Keine Habits erfasst'
    : `${completion.successCount} von ${completion.habitCount} Habits erledigt`;
  return `${formatShortDate(dateKey)}: ${summary}`;
}

export function CalendarDayCell({
  dateKey,
  isToday,
  entries,
  completion,
  habitById,
  maxCountByHabitId,
  onSelect,
}: Props) {
  const isUntracked = entries.length === 0;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onSelect}
          aria-label={getAriaLabel(dateKey, isUntracked, completion)}
          data-testid="calendar-day-cell"
          className={cn(
            'flex h-10 flex-col items-center justify-center gap-0.5 rounded-lg border transition-all hover:scale-[1.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            isUntracked ? UNTRACKED_DAY_CLASS : COMPLETION_LEVEL_CLASSES[completion.level],
            completion.hasSuperFail && SUPER_FAIL_DAY_CLASS,
            isToday && 'ring-2 ring-primary ring-offset-1 ring-offset-card',
          )}
        >
          <span className="text-[11px] font-semibold leading-none tabular-nums">
            {Number(dateKey.slice(8, 10))}
          </span>
          {!isUntracked && completion.habitCount > 0 ? (
            <span className="text-[8px] leading-none tabular-nums opacity-75">
              {completion.successCount}/{completion.habitCount}
            </span>
          ) : null}
        </button>
      </TooltipTrigger>

      <CalendarDayTooltip
        dateKey={dateKey}
        entries={entries}
        habitById={habitById}
        maxCountByHabitId={maxCountByHabitId}
      />
    </Tooltip>
  );
}
