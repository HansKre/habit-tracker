import type { HabitCounterSummaryDto } from '@shared/stats';
import { formatCompactDate } from '@/lib/date-format';
import { formatGermanNumber } from '@/lib/habit-meta';

type Props = {
  summary: HabitCounterSummaryDto;
  onSelectDay: (dateKey: string) => void;
};

export function MaxValue({ summary, onSelectDay }: Props) {
  const { maxCountDate } = summary;
  if (!maxCountDate) {
    return <>0</>;
  }
  return (
    <button
      type="button"
      onClick={() => onSelectDay(maxCountDate)}
      className="text-left transition-colors hover:text-primary"
      data-testid="counter-max-value"
    >
      <span className="block">{formatGermanNumber(summary.maxCount)}</span>
      <span className="block text-[10px] font-normal text-muted-foreground">
        am {formatCompactDate(maxCountDate)}
      </span>
    </button>
  );
}
