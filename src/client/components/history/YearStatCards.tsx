import { AlertCircle, CalendarDays, CheckCircle2, Sparkles } from 'lucide-react';
import type { YearDayStatsDto } from '@shared/stats';
import { YearStatCard } from './YearStatCard';
import { ValueSuffix } from './ValueSuffix';

type Props = {
  stats: YearDayStatsDto;
};

const daysWord = (count: number) => (count === 1 ? 'Tag' : 'Tage');

export function YearStatCards({ stats }: Props) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" data-testid="year-stat-cards">
      <YearStatCard
        icon={CalendarDays}
        iconClassName="text-primary"
        label="Erfasste Tage"
        value={
          <>
            {stats.trackedDays} <ValueSuffix>{`/ ${stats.elapsedDays}`}</ValueSuffix>
          </>
        }
      />
      <YearStatCard
        icon={AlertCircle}
        label="Nicht erfasst"
        tone="warning"
        value={
          <>
            {stats.untrackedDays}{' '}
            <ValueSuffix muted={false}>{daysWord(stats.untrackedDays)}</ValueSuffix>
          </>
        }
      />
      <YearStatCard
        icon={CheckCircle2}
        iconClassName="text-emerald-500"
        label="Erledigte Einträge"
        value={
          <>
            {stats.successEntries} <ValueSuffix>{`(${stats.successRate} %)`}</ValueSuffix>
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
        label="Alle Habits erledigt"
        value={
          <>
            {stats.allCompletedDays} <ValueSuffix>{daysWord(stats.allCompletedDays)}</ValueSuffix>
          </>
        }
      />
    </div>
  );
}
