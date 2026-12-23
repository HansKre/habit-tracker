import { BarChart3, CheckCircle2, Flame, Sigma, TrendingUp } from 'lucide-react';
import type { HabitType } from '@shared/schemas';
import type { HabitCounterSummaryDto } from '@shared/stats';
import { StatTile } from '@/components/common/StatTile';
import { formatGermanNumber, HABIT_TYPE_META } from '@/lib/habit-meta';
import { FailEntriesList } from './FailEntriesList';
import { MonthlyBarChart } from './MonthlyBarChart';
import { SmallCounterDistribution } from './SmallCounterDistribution';
import { MaxValue } from './MaxValue';

type Props = {
  year: number;
  habitType: HabitType;
  summary: HabitCounterSummaryDto;
  referenceDate: string;
  onSelectDay: (dateKey: string) => void;
};

const TILE_CLASS = 'bg-background/70';

export function CounterSummary({ year, habitType, summary, referenceDate, onSelectDay }: Props) {
  const successRate =
    summary.trackedDays > 0 ? Math.round((summary.zeroDays / summary.trackedDays) * 100) : 0;

  return (
    <div className="space-y-3 rounded-xl border bg-muted/15 p-3.5" data-testid="counter-summary">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-primary" aria-hidden="true" />
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Zähler-Auswertung ({year}) · {HABIT_TYPE_META[habitType].label}
          </h3>
        </div>
        <span className="text-[11px] text-muted-foreground tabular-nums">
          {summary.trackedDays} erfasste Tage
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" data-testid="counter-summary-tiles">
        <StatTile
          icon={Sigma}
          iconClassName="text-primary"
          label={`Gesamt (${year})`}
          value={formatGermanNumber(summary.totalCount)}
          className={TILE_CLASS}
        />
        <StatTile
          icon={TrendingUp}
          iconClassName="text-rose-500"
          label="Ø pro Fail-Tag"
          value={formatGermanNumber(summary.avgOnFailDays)}
          hint={`Ø alle Tage: ${formatGermanNumber(summary.avgPerTrackedDay)}`}
          className={TILE_CLASS}
        />
        <StatTile
          icon={Flame}
          iconClassName="text-red-500"
          label="Höchstwert"
          value={<MaxValue summary={summary} onSelectDay={onSelectDay} />}
          className={TILE_CLASS}
        />
        <StatTile
          icon={CheckCircle2}
          iconClassName="text-emerald-500"
          label="Erfolgsquote (0)"
          value={`${successRate} %`}
          hint={`${summary.zeroDays} / ${summary.trackedDays} Tage`}
          className={TILE_CLASS}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2" data-testid="counter-summary-charts">
        <MonthlyBarChart year={year} monthly={summary.monthly} referenceDate={referenceDate} />
        {habitType === 'small_counter' ? (
          <SmallCounterDistribution summary={summary} />
        ) : (
          <FailEntriesList
            year={year}
            failEntries={summary.failEntries}
            maxCount={summary.maxCount}
            onSelectDay={onSelectDay}
          />
        )}
      </div>
    </div>
  );
}
