import type { HabitCounterSummaryDto } from '@shared/stats';
import { getSmallCounterTone } from '@/lib/habit-meta';
import { DistributionRow } from './DistributionRow';

type Props = {
  summary: HabitCounterSummaryDto;
};

export function SmallCounterDistribution({ summary }: Props) {
  const { smallBuckets, trackedDays } = summary;
  const rows = [
    { label: '0 (Erfolg)', count: smallBuckets.zero, barClass: 'bg-emerald-500' },
    { label: '1×', count: smallBuckets.one, barClass: getSmallCounterTone(1).dotClass },
    { label: '2×', count: smallBuckets.two, barClass: getSmallCounterTone(2).dotClass },
    { label: '3×', count: smallBuckets.three, barClass: getSmallCounterTone(3).dotClass },
    { label: '4+×', count: smallBuckets.fourPlus, barClass: getSmallCounterTone(4).dotClass },
  ];

  return (
    <div
      className="rounded-xl border bg-background/70 p-3"
      data-testid="small-counter-distribution"
    >
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Verteilung (0 / 1× / 2× / 3× / 4+×)
      </p>
      <div className="space-y-2">
        {rows.map((row) => (
          <DistributionRow
            key={row.label}
            label={row.label}
            count={row.count}
            pct={trackedDays > 0 ? Math.round((row.count / trackedDays) * 100) : 0}
            barClass={row.barClass}
          />
        ))}
      </div>
    </div>
  );
}
