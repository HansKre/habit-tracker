import type { WinningStreakDto } from '@shared/stats';
import { Badge } from '@/components/ui/badge';

type Props = {
  streak: Pick<WinningStreakDto, 'isCurrent' | 'isLongest'>;
};

const BADGE_CLASS = 'px-1.5 py-0 text-[10px]';

export function StreakStatusBadges({ streak }: Props) {
  return (
    <div className="inline-flex flex-wrap justify-end gap-1" data-testid="streak-status-badges">
      {streak.isCurrent ? (
        <Badge variant="success" className={BADGE_CLASS}>
          Aktiv
        </Badge>
      ) : null}
      {streak.isLongest ? (
        <Badge variant="default" className={BADGE_CLASS}>
          Rekord
        </Badge>
      ) : null}
      {!streak.isCurrent && !streak.isLongest ? (
        <Badge variant="outline" className={BADGE_CLASS}>
          Beendet
        </Badge>
      ) : null}
    </div>
  );
}
