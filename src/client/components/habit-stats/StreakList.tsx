import type { WinningStreakDto } from '@shared/stats';
import { SUCCESS_CELL_CLASS } from './heat-cell-styles';
import { StreakListItem } from './StreakListItem';

type Props = {
  streaks: WinningStreakDto[];
  longestStreak: number;
  onSelectDay: (dateKey: string) => void;
};

export function StreakList({ streaks, longestStreak, onSelectDay }: Props) {
  const maxLen = Math.max(1, longestStreak);
  return (
    <div className="max-h-80 space-y-1.5 overflow-y-auto pr-1" data-testid="streak-list">
      {streaks.map((streak) => (
        <StreakListItem
          key={`${streak.startDate}-${streak.endDate}`}
          streak={streak}
          barWidth={Math.max(8, Math.round((streak.length / maxLen) * 100))}
          swatchClass={SUCCESS_CELL_CLASS}
          onSelect={() => onSelectDay(streak.endDate)}
        />
      ))}
    </div>
  );
}
