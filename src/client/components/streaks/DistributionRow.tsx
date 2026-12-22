import { pluralizeDays } from '@/lib/date-format';
import { cn } from '@/lib/utils';

type Props = {
  label: string;
  count: number;
  pct: number;
  barClass: string;
};

export function DistributionRow({ label, count, pct, barClass }: Props) {
  return (
    <div className="space-y-1" data-testid="distribution-row">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground tabular-nums">
          {pluralizeDays(count)} ({pct} %)
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        {count > 0 ? (
          <div
            className={cn('h-full rounded-full', barClass)}
            style={{ width: `${Math.max(4, pct)}%` }}
          />
        ) : null}
      </div>
    </div>
  );
}
