import type { DayFeedItemDto, HabitDto } from '@shared/schemas';
import { DayRow } from '@/components/day-row/DayRow';
import { shiftDateKey } from '@shared/stats';
import { FeedSentinel } from './FeedSentinel';
import { useDayEntryHandlers } from './use-day-entry-handlers';
import { useInfiniteScroll } from './use-infinite-scroll';

type Props = {
  days: DayFeedItemDto[];
  habits: HabitDto[];
  todayKey: string;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => unknown;
};

export function DayFeed({
  days,
  habits,
  todayKey,
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
}: Props) {
  const handlers = useDayEntryHandlers();
  const sentinelRef = useInfiniteScroll({ hasNextPage, isFetchingNextPage, fetchNextPage });
  const yesterdayKey = shiftDateKey(todayKey, -1);

  return (
    <div className="space-y-3" data-testid="day-feed">
      {days.map((day) => (
        <DayRow
          key={day.date}
          day={day}
          habits={habits}
          todayKey={todayKey}
          yesterdayKey={yesterdayKey}
          {...handlers}
        />
      ))}
      <FeedSentinel
        ref={sentinelRef}
        hasNextPage={hasNextPage}
        isFetchingNextPage={isFetchingNextPage}
        onLoadMore={() => void fetchNextPage()}
      />
    </div>
  );
}
