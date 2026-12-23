import type { HabitCounterMonthSummaryDto } from '@shared/stats';
import { MonthBar } from './MonthBar';

type Props = {
  year: number;
  monthly: HabitCounterMonthSummaryDto[];
  referenceDate: string;
};

export function MonthlyBarChart({ year, monthly, referenceDate }: Props) {
  const maxMonthly = Math.max(1, ...monthly.map((m) => m.total));
  return (
    <div className="rounded-xl border bg-background/70 p-3" data-testid="monthly-bar-chart">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Monatsverlauf ({year})
      </p>
      <div className="grid grid-cols-12 items-end gap-1.5 pt-2">
        {monthly.map((month) => (
          <MonthBar
            key={month.monthIndex0}
            year={year}
            month={month}
            maxMonthly={maxMonthly}
            isFuture={
              `${year}-${String(month.monthIndex0 + 1).padStart(2, '0')}-01` > referenceDate
            }
          />
        ))}
      </div>
    </div>
  );
}
