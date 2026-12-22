import { CheckCircle2, Flame, Trophy } from 'lucide-react';
import type { HabitWinningStreaksDto } from '@shared/stats';
import { StatTile } from '@/components/common/StatTile';
import { DaysValue } from './DaysValue';

type Props = {
  stats: HabitWinningStreaksDto;
};

const TILE_CLASS = 'bg-muted/35';

export function StreakStatTiles({ stats }: Props) {
  const streakCount = stats.streaks.length;
  return (
    <div className="grid flex-1 grid-cols-3 gap-2.5" data-testid="streak-stat-tiles">
      <StatTile
        icon={Flame}
        iconClassName="text-amber-500"
        label="Aktuelle Serie"
        value={<DaysValue count={stats.currentStreak} />}
        className={TILE_CLASS}
      />
      <StatTile
        icon={Trophy}
        iconClassName="text-primary"
        label="Längste Serie"
        value={<DaysValue count={stats.longestStreak} />}
        className={TILE_CLASS}
      />
      <StatTile
        icon={CheckCircle2}
        iconClassName="text-emerald-500"
        label="Erfolgstage"
        value={
          <>
            {stats.totalSuccessDays}{' '}
            <span className="text-xs font-normal text-muted-foreground">
              · {streakCount} {streakCount === 1 ? 'Serie' : 'Serien'}
            </span>
          </>
        }
        className={TILE_CLASS}
      />
    </div>
  );
}
