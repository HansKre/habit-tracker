import type { CounterTone } from '@/lib/habit-meta';
import { cn } from '@/lib/utils';

type Props = {
  count: number;
  tone: CounterTone;
};

const MAX_VISIBLE_PIPS = 5;

export function SmallCounterPips({ count, tone }: Props) {
  const visiblePips = Math.min(count, MAX_VISIBLE_PIPS);
  const overflowPips = Math.max(0, count - MAX_VISIBLE_PIPS);

  return (
    <div
      className="mt-2 flex items-center justify-between gap-2 border-t border-border/40 pt-1.5"
      data-testid="small-counter-pips"
    >
      <div className="flex items-center gap-1" aria-hidden="true">
        {Array.from({ length: visiblePips }).map((_, idx) => (
          <span key={idx} className={cn('h-2 w-2 rounded-full transition-colors', tone.dotClass)} />
        ))}
        {overflowPips > 0 ? (
          <span className={cn('text-[10px] font-semibold tabular-nums', tone.textClass)}>
            +{overflowPips}
          </span>
        ) : null}
      </div>
      <span className={cn('text-[11px] font-semibold tabular-nums', tone.textClass)}>{count}×</span>
    </div>
  );
}
