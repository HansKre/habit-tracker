import type { CounterTone } from '@/lib/habit-meta';
import { cn } from '@/lib/utils';

type Props = {
  count: number;
  max: number;
  tone: CounterTone;
  dotClassName?: string;
  className?: string;
};

/** Up to `max` dots, then "+N". */
export function CounterPips({ count, max, tone, dotClassName = 'h-2 w-2', className }: Props) {
  const overflow = count - max;
  return (
    <span
      className={cn('inline-flex items-center gap-1', className)}
      aria-hidden="true"
      data-testid="counter-pips"
    >
      {Array.from({ length: Math.min(count, max) }).map((_, idx) => (
        <span key={idx} className={cn('rounded-full', dotClassName, tone.dotClass)} />
      ))}
      {overflow > 0 ? (
        <span className={cn('text-[10px] font-semibold tabular-nums', tone.textClass)}>
          +{overflow}
        </span>
      ) : null}
    </span>
  );
}
