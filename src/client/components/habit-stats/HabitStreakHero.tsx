import { CalendarRange, Flame, Percent, Trophy, XCircle } from 'lucide-react';
import { StatTile } from '@/components/common/StatTile';
import { DaysValue } from './DaysValue';
import { RATE_WINDOW_DAYS, type HabitStats } from './use-habit-stats';

type Props = {
  stats: HabitStats;
  year: number;
};

const TILE_CLASS = 'bg-card p-3';

function formatRate(rate: HabitStats['rateYear']): string {
  return rate.trackedDays > 0 ? `${rate.rate} %` : '–';
}

export function HabitStreakHero({ stats, year }: Props) {
  const { streaks, rateLast30, rateYear } = stats;
  const failDays = rateYear.trackedDays - rateYear.successDays;
  return (
    <div
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
      data-testid="habit-streak-hero"
    >
      <StatTile
        icon={Flame}
        iconClassName="text-amber-500"
        label="Aktuelle Serie"
        value={<DaysValue count={streaks.currentStreak} />}
        className={TILE_CLASS}
      />
      <StatTile
        icon={Trophy}
        iconClassName="text-primary"
        label="Rekord"
        value={<DaysValue count={streaks.longestStreak} />}
        hint={`${streaks.streaks.length} ${streaks.streaks.length === 1 ? 'Serie' : 'Serien'} insgesamt`}
        className={TILE_CLASS}
      />
      <StatTile
        icon={Percent}
        iconClassName="text-emerald-500"
        label={`Letzte ${RATE_WINDOW_DAYS} Tage`}
        value={formatRate(rateLast30)}
        hint={`${rateLast30.successDays} / ${rateLast30.trackedDays} erfasste Tage`}
        className={TILE_CLASS}
      />
      <StatTile
        icon={CalendarRange}
        iconClassName="text-sky-500"
        label={`Jahr ${year}`}
        value={formatRate(rateYear)}
        hint={`${rateYear.successDays} / ${rateYear.trackedDays} erfasste Tage`}
        className={TILE_CLASS}
      />
      <StatTile
        icon={XCircle}
        iconClassName="text-red-500"
        label={`Fail-Tage ${year}`}
        value={<DaysValue count={failDays} />}
        hint={`von ${rateYear.trackedDays} erfassten Tagen`}
        className={TILE_CLASS}
      />
    </div>
  );
}
