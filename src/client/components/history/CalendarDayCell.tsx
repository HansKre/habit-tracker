import type { CalendarEntryDto, HabitDto } from '@shared/schemas';
import { getEffectiveCount, isCounterHabitType } from '@shared/stats';
import { Tooltip, TooltipTrigger } from '@/components/ui/tooltip';
import { formatShortDate } from '@/lib/date-format';
import { getCounterTone } from '@/lib/entry-status';
import { HABIT_COLOR_META, type CounterTone } from '@/lib/habit-meta';
import { cn } from '@/lib/utils';
import { CalendarDayTooltip } from './CalendarDayTooltip';
import { CellEntryMarkers } from './CellEntryMarkers';
import { HighlightedCounterValue } from './HighlightedCounterValue';
import type { CalendarLookup } from './types';
import { UntrackedDayMarker } from './UntrackedDayMarker';

type Props = CalendarLookup & {
  dateKey: string;
  isToday: boolean;
  /** Sorted in habit order. */
  entries: CalendarEntryDto[];
  highlightedHabit: HabitDto | null;
  onSelect: () => void;
};

function getCellClass(
  tone: CounterTone | null,
  isUntracked: boolean,
  highlightedSuccessBorder: string | null,
  hasSuperFail: boolean,
): string {
  if (tone) {
    return tone.cellClass;
  }
  if (isUntracked) {
    return 'border-dashed border-amber-500/70 bg-amber-500/[0.08] hover:bg-amber-500/15';
  }
  if (highlightedSuccessBorder) {
    return cn('bg-emerald-500/[0.12] hover:bg-emerald-500/[0.18]', highlightedSuccessBorder);
  }
  if (hasSuperFail) {
    return 'border-red-500/50 bg-red-500/[0.06] hover:bg-red-500/[0.12]';
  }
  return 'border-border bg-card hover:bg-accent/60';
}

function getAriaLabel(dateKey: string, entryCount: number): string {
  const summary =
    entryCount === 0
      ? 'Keine Habits erfasst'
      : `${entryCount} ${entryCount === 1 ? 'Habit' : 'Habits'} erfasst`;
  return `${formatShortDate(dateKey)}: ${summary}`;
}

export function CalendarDayCell({
  dateKey,
  isToday,
  entries,
  highlightedHabit,
  habitById,
  maxCountByHabitId,
  onSelect,
}: Props) {
  const isUntracked = entries.length === 0;
  const hasSuperFail = entries.some((entry) => entry.status === 'super_fail');
  const highlightedEntry = highlightedHabit
    ? entries.find((entry) => entry.habitId === highlightedHabit.id)
    : undefined;
  const isCounterHighlight =
    highlightedHabit !== null && isCounterHabitType(highlightedHabit.habitType);
  const counterValue =
    isCounterHighlight && highlightedEntry ? (getEffectiveCount(highlightedEntry) ?? 0) : null;
  const counterTone =
    highlightedHabit && counterValue !== null
      ? getCounterTone(
          highlightedHabit.habitType,
          counterValue,
          maxCountByHabitId.get(highlightedHabit.id) ?? 1,
        )
      : null;
  const highlightedSuccessBorder =
    highlightedHabit && highlightedEntry?.status === 'success'
      ? HABIT_COLOR_META[highlightedHabit.color].dotBorder
      : null;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onSelect}
          aria-label={getAriaLabel(dateKey, entries.length)}
          data-testid="calendar-day-cell"
          className={cn(
            'flex h-11 flex-col items-center justify-between rounded-lg border p-1 transition-all hover:scale-[1.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            getCellClass(counterTone, isUntracked, highlightedSuccessBorder, hasSuperFail),
            isToday && 'ring-2 ring-primary/60',
          )}
        >
          <span
            className={cn(
              'text-[10px] font-semibold leading-none tabular-nums',
              isToday ? 'text-primary' : 'text-foreground/85',
            )}
          >
            {Number(dateKey.slice(8, 10))}
          </span>

          {highlightedHabit && isCounterHighlight ? (
            <HighlightedCounterValue
              habitType={highlightedHabit.habitType}
              value={counterValue}
              tone={counterTone}
              isUntracked={isUntracked}
            />
          ) : isUntracked ? (
            <UntrackedDayMarker />
          ) : (
            <CellEntryMarkers
              entries={entries}
              habitById={habitById}
              maxCountByHabitId={maxCountByHabitId}
              highlightedHabitId={highlightedHabit?.id ?? null}
            />
          )}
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
