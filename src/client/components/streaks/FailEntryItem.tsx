import { formatShortDate } from '@/lib/date-format';
import { formatGermanNumber, getLargeCounterTone } from '@/lib/habit-meta';
import { cn } from '@/lib/utils';
import type { FailEntry } from './types';

type Props = {
  entry: FailEntry;
  maxCount: number;
  onSelect: () => void;
};

export function FailEntryItem({ entry, maxCount, onSelect }: Props) {
  const widthPct = Math.max(8, Math.round((entry.count / maxCount) * 100));
  const tone = getLargeCounterTone(entry.count, maxCount);
  return (
    <button
      type="button"
      onClick={onSelect}
      data-testid="fail-entry-item"
      className="block w-full rounded-md p-1 text-left transition-colors hover:bg-muted/60"
    >
      <div className="mb-0.5 flex items-center justify-between text-xs tabular-nums">
        <span className="text-muted-foreground">{formatShortDate(entry.date)}</span>
        <span className={cn('font-semibold', tone.textClass)}>
          {formatGermanNumber(entry.count)}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn('h-full rounded-full', tone.dotClass)}
          style={{ width: `${widthPct}%` }}
        />
      </div>
    </button>
  );
}
