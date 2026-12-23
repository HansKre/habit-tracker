import type { HabitCounterMonthSummaryDto } from '@shared/stats';
import { SHORT_MONTH_NAMES } from '@/lib/date-format';
import { formatCompactCount, formatGermanNumber } from '@/lib/habit-meta';
import { cn } from '@/lib/utils';

type Props = {
  year: number;
  month: HabitCounterMonthSummaryDto;
  maxMonthly: number;
  isFuture: boolean;
};

export function MonthBar({ year, month, maxMonthly, isFuture }: Props) {
  const name = SHORT_MONTH_NAMES[month.monthIndex0];
  const heightPct =
    month.total > 0 ? Math.max(12, Math.round((month.total / maxMonthly) * 100)) : 0;
  const title = `${name} ${year}: Summe ${formatGermanNumber(month.total)} · ${month.failDays} Fail-Tage · ${month.zeroDays} Erfolgstage · Max ${formatGermanNumber(month.max)}`;
  const valueLabel =
    month.total > 0 ? formatCompactCount(month.total) : month.zeroDays > 0 ? '0' : '';

  return (
    <div
      title={title}
      className={cn('flex flex-col items-center gap-1', isFuture && 'opacity-30')}
      data-testid="monthly-bar"
    >
      <span className="h-3.5 text-[9px] font-medium text-muted-foreground tabular-nums">
        {valueLabel}
      </span>
      <div className="flex h-20 w-full items-end justify-center rounded-md bg-muted/40 p-0.5">
        {month.total > 0 ? (
          <div
            className="w-full rounded-sm bg-red-500/80 transition-all dark:bg-red-500/75"
            style={{ height: `${heightPct}%` }}
          />
        ) : month.zeroDays > 0 ? (
          <div
            className="h-full w-full rounded-sm bg-emerald-500/80 dark:bg-emerald-500/75"
            aria-label="Kein Fail"
          />
        ) : null}
      </div>
      <span className="text-[10px] text-muted-foreground">{name}</span>
    </div>
  );
}
