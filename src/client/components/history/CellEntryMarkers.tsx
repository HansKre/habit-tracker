import type { CalendarEntryDto } from '@shared/schemas';
import { CellEntryMarker } from './CellEntryMarker';
import type { CalendarLookup } from './types';

type Props = CalendarLookup & {
  entries: CalendarEntryDto[];
  highlightedHabitId: string | null;
};

const MAX_MARKERS = 8;

export function CellEntryMarkers({
  entries,
  habitById,
  maxCountByHabitId,
  highlightedHabitId,
}: Props) {
  const visibleCount = entries.length > MAX_MARKERS ? MAX_MARKERS - 1 : entries.length;
  const visibleEntries = entries.slice(0, visibleCount);
  const overflowCount = entries.length - visibleEntries.length;

  return (
    <div
      className="flex max-w-full flex-wrap items-center justify-center gap-[2px]"
      data-testid="cell-entry-markers"
    >
      {visibleEntries.map((entry) => (
        <CellEntryMarker
          key={entry.habitId}
          entry={entry}
          habit={habitById.get(entry.habitId)}
          maxCount={maxCountByHabitId.get(entry.habitId) ?? 1}
          hasRoomForPills={visibleEntries.length <= 2}
          dimmed={highlightedHabitId !== null && entry.habitId !== highlightedHabitId}
        />
      ))}
      {overflowCount > 0 ? (
        <span className="text-[8px] font-bold leading-none text-muted-foreground">
          +{overflowCount}
        </span>
      ) : null}
    </div>
  );
}
