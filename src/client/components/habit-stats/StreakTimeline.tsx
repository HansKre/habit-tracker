import { useMemo, useState } from 'react';
import type { HabitColor } from '@shared/schemas';
import type { HabitWinningStreaksDto } from '@shared/stats';
import { SegmentedToggle } from '@/components/common/SegmentedToggle';
import { SectionCard } from './SectionCard';
import { StreakList } from './StreakList';

type StreakSort = 'newest' | 'longest';

type Props = {
  stats: HabitWinningStreaksDto;
  color: HabitColor;
  onSelectDay: (dateKey: string) => void;
};

const SORT_OPTIONS = [
  { value: 'newest', label: 'Neueste' },
  { value: 'longest', label: 'Längste' },
] as const;

export function StreakTimeline({ stats, color, onSelectDay }: Props) {
  const [sortBy, setSortBy] = useState<StreakSort>('newest');

  const sortedStreaks = useMemo(() => {
    const list = [...stats.streaks];
    if (sortBy === 'longest') {
      list.sort((a, b) => b.length - a.length || b.endDate.localeCompare(a.endDate));
    } else {
      list.sort((a, b) => b.endDate.localeCompare(a.endDate));
    }
    return list;
  }, [stats, sortBy]);

  return (
    <SectionCard
      title="Serien"
      testId="streak-timeline"
      actions={
        sortedStreaks.length > 1 ? (
          <SegmentedToggle
            value={sortBy}
            options={SORT_OPTIONS}
            onChange={setSortBy}
            size="xs"
            ariaLabel="Serien sortieren"
          />
        ) : null
      }
    >
      {sortedStreaks.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Noch keine erfolgreichen Tage erfasst.
        </p>
      ) : (
        <StreakList
          streaks={sortedStreaks}
          longestStreak={stats.longestStreak}
          color={color}
          onSelectDay={onSelectDay}
        />
      )}
    </SectionCard>
  );
}
