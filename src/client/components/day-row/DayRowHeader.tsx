import { Badge } from '@/components/ui/badge';
import { DayRowTitle } from './DayRowTitle';

type Props = {
  date: string;
  isToday: boolean;
  isYesterday: boolean;
  isUntracked: boolean;
};

export function DayRowHeader({ date, isToday, isYesterday, isUntracked }: Props) {
  return (
    <div
      className="mb-2.5 flex flex-wrap items-center justify-between gap-2"
      data-testid="day-row-header"
    >
      <div className="flex flex-wrap items-baseline gap-2">
        <DayRowTitle date={date} isToday={isToday} isYesterday={isYesterday} />
      </div>

      {isUntracked ? (
        <Badge
          variant="outline"
          className="border-amber-500/60 bg-amber-500/10 text-[11px] text-amber-700 dark:text-amber-300"
          data-testid="day-row-untracked-badge"
        >
          Nicht erfasst
        </Badge>
      ) : null}
    </div>
  );
}
