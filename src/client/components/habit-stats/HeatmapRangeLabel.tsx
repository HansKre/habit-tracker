import { formatDateRange, formatShortDate } from '@/lib/date-format';

type Props = {
  months: number;
  from: string;
  to: string;
};

/** e.g. "Letzte 3 Monate · 24.09.2026 – 23.12.2026" */
export function HeatmapRangeLabel({ months, from, to }: Props) {
  return (
    <p className="text-[11px] text-muted-foreground tabular-nums" data-testid="heatmap-range-label">
      Letzte {months} Monate · {formatDateRange(from, to, formatShortDate)}
    </p>
  );
}
