import { CalendarDays, CheckCircle2, Sparkles } from 'lucide-react';
import type { YearDayStatsDto } from '@shared/stats';
import { YearStatCard } from './YearStatCard';
import { ValueSuffix } from './ValueSuffix';

type Props = {
  stats: YearDayStatsDto;
};

const daysWord = (count: number) => (count === 1 ? 'Tag' : 'Tage');

export function YearStatCards({ stats }: Props) {
  return (
    <div className="grid grid-cols-3 gap-3" data-testid="year-stat-cards">
      <YearStatCard
        icon={CalendarDays}
        iconClassName="text-primary"
        label="Erfasste Tage"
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
        value={
          <>
            {stats.successRate} <ValueSuffix>%</ValueSuffix>
          </>
        }
        footer={
          stats.superFailEntries > 0 ? (
            <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
              {stats.superFailEntries} Super-Fail{stats.superFailEntries === 1 ? '' : 's'}
            </p>
          ) : null
        }
      />
      <YearStatCard
        icon={Sparkles}
        iconClassName="text-sky-500"
        label="Perfekte Tage"
        value={
          <>
            {stats.allCompletedDays} <ValueSuffix>{daysWord(stats.allCompletedDays)}</ValueSuffix>
          </>
        }
      />
    </div>
  );
}
