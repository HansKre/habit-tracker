import { useState } from 'react';
import { CalendarDays, CheckCircle2, Sparkles } from 'lucide-react';
import type { HabitDto } from '@shared/schemas';
import type { YearDayStatsDto } from '@shared/stats';
import { getStatDrilldownContent, type StatDrilldownKind } from './stat-drilldown';
import { StatDrilldownDialog } from './StatDrilldownDialog';
import { SuperFailFooterButton } from './SuperFailFooterButton';
import { YearStatCard } from './YearStatCard';
import { ValueSuffix } from './ValueSuffix';

type Props = {
  stats: YearDayStatsDto;
  habitById: ReadonlyMap<string, HabitDto>;
  onSelectDay: (dateKey: string) => void;
};

const daysWord = (count: number) => (count === 1 ? 'Tag' : 'Tage');

export function YearStatCards({ stats, habitById, onSelectDay }: Props) {
  const [drilldown, setDrilldown] = useState<StatDrilldownKind | null>(null);

  return (
    <div className="grid grid-cols-3 gap-3" data-testid="year-stat-cards">
      <YearStatCard
        icon={CalendarDays}
        iconClassName="text-primary"
        label="Erfasste Tage"
        onClick={() => setDrilldown('untracked')}
        value={
          <>
            {stats.trackedDays} <ValueSuffix>{`/ ${stats.elapsedDays}`}</ValueSuffix>
          </>
        }
        footer={
          stats.untrackedDays > 0 ? (
            <p className="mt-1 text-xs font-medium text-amber-700 dark:text-amber-300">
              {stats.untrackedDays} {daysWord(stats.untrackedDays)} offen
            </p>
          ) : null
        }
      />
      <YearStatCard
        icon={CheckCircle2}
        iconClassName="text-emerald-500"
        label="Erfolgsquote"
        onClick={() => setDrilldown('fail')}
        value={
          <>
            {stats.successRate} <ValueSuffix>%</ValueSuffix>
          </>
        }
        footer={
          stats.superFailEntries > 0 ? (
            <SuperFailFooterButton
              count={stats.superFailEntries}
              onClick={() => setDrilldown('superFail')}
            />
          ) : null
        }
      />
      <YearStatCard
        icon={Sparkles}
        iconClassName="text-sky-500"
        label="Perfekte Tage"
        onClick={() => setDrilldown('perfect')}
        value={
          <>
            {stats.allCompletedDays} <ValueSuffix>{daysWord(stats.allCompletedDays)}</ValueSuffix>
          </>
        }
      />
      <StatDrilldownDialog
        content={drilldown ? getStatDrilldownContent(drilldown, stats) : null}
        habitById={habitById}
        onClose={() => setDrilldown(null)}
        onSelectDay={onSelectDay}
      />
    </div>
  );
}
