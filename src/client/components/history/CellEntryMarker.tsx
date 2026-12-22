import type { CalendarEntryDto, HabitDto } from '@shared/schemas';
import { getEffectiveCount } from '@shared/stats';
import { EntryStatusDot } from '@/components/common/EntryStatusDot';
import { getCounterTone } from '@/lib/entry-status';
import { formatCompactCount } from '@/lib/habit-meta';
import { cn } from '@/lib/utils';

type Props = {
  entry: CalendarEntryDto;
  habit: HabitDto | undefined;
  maxCount: number;
  /** Few markers in the cell leave room for numeric pills instead of squares. */
  hasRoomForPills: boolean;
  dimmed: boolean;
};

export function CellEntryMarker({ entry, habit, maxCount, hasRoomForPills, dimmed }: Props) {
  const habitType = habit?.habitType ?? 'comment';
  const color = habit?.color ?? 'emerald';
  const count = habitType !== 'comment' ? (getEffectiveCount(entry) ?? 0) : 0;
  const tone = getCounterTone(habitType, count, maxCount);
  const showPill = tone !== null && count > 0 && (habitType === 'small_counter' || hasRoomForPills);

  if (showPill) {
    return (
      <span
        data-testid="cell-entry-marker"
        className={cn(
          'inline-flex h-3.5 min-w-[14px] items-center justify-center rounded px-[3px] text-[9px] font-bold leading-none tabular-nums transition-opacity',
          tone.pillClass,
          dimmed && 'opacity-20',
        )}
      >
        {habitType === 'small_counter' ? count : formatCompactCount(count)}
      </span>
    );
  }

  return (
    <EntryStatusDot
      habitType={habitType}
      color={color}
      entry={entry}
      counterTone={tone}
      sizeClassName={count > 0 ? 'h-2 w-2' : 'h-1.5 w-1.5'}
      dimmed={dimmed}
    />
  );
}
