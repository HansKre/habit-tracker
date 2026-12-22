import { CardHeader, CardTitle } from '@/components/ui/card';
import { MONTH_NAMES } from '@/lib/date-format';

type Props = {
  monthIndex0: number;
  elapsed: number;
  tracked: number;
};

export function MonthCalendarHeader({ monthIndex0, elapsed, tracked }: Props) {
  const untracked = elapsed - tracked;
  return (
    <CardHeader className="pb-2.5 pt-4" data-testid="month-calendar-header">
      <div className="flex items-baseline justify-between gap-2">
        <CardTitle className="text-base font-semibold">{MONTH_NAMES[monthIndex0]}</CardTitle>
        {elapsed > 0 ? (
          <span className="text-[11px] text-muted-foreground tabular-nums">
            {tracked}/{elapsed} erfasst
            {untracked > 0 ? (
              <span className="text-amber-600 dark:text-amber-400"> · {untracked} offen</span>
            ) : null}
          </span>
        ) : (
          <span className="text-[11px] text-muted-foreground">Zukunft</span>
        )}
      </div>
    </CardHeader>
  );
}
