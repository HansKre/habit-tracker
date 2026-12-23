import { Flame, Trophy } from 'lucide-react';
import type { WinningStreakDto } from '@shared/stats';
import { formatCompactDate, formatDateRange, pluralizeDays } from '@/lib/date-format';
import { cn } from '@/lib/utils';

type Props = {
  streak: WinningStreakDto;
  barWidth: number;
  swatchClass: string;
  onSelect: () => void;
};

export function StreakListItem({ streak, barWidth, swatchClass, onSelect }: Props) {
  return (
    <button
      type="button"
      onClick={onSelect}
      data-testid="streak-list-item"
      className="group block w-full rounded-lg p-1 text-left transition-colors hover:bg-muted/60"
    >
      <div className="mb-1 flex items-center justify-between gap-2 text-xs">
        <span className="font-medium tabular-nums">
          {formatDateRange(streak.startDate, streak.endDate, formatCompactDate)}
        </span>
        <span className="inline-flex items-center gap-1 font-semibold tabular-nums">
          {streak.isCurrent ? (
            <Flame className="h-3 w-3 text-amber-500" aria-label="Aktiv" />
          ) : null}
          {streak.isLongest ? (
            <Trophy className="h-3 w-3 text-primary" aria-label="Rekord" />
          ) : null}
          {pluralizeDays(streak.length)}
        </span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn('h-full rounded-full transition-all group-hover:opacity-90', swatchClass)}
          style={{ width: `${barWidth}%` }}
        />
      </div>
    </button>
  );
}
