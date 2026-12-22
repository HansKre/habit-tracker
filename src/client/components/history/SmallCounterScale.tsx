import { LegendItem } from '@/components/common/LegendItem';
import { getSmallCounterTone } from '@/lib/habit-meta';
import { cn } from '@/lib/utils';

const LEVELS = [1, 2, 3, 4] as const;

export function SmallCounterScale() {
  return (
    <LegendItem
      testId="small-counter-scale"
      marker={LEVELS.map((lvl) => (
        <span
          key={lvl}
          className={cn(
            'inline-flex h-4 min-w-[16px] items-center justify-center rounded border px-1 text-[9px] font-bold',
            getSmallCounterTone(lvl).cellClass,
            getSmallCounterTone(lvl).textClass,
          )}
        >
          {lvl === 4 ? '4+' : lvl}
        </span>
      ))}
    >
      Zähler-Intensität (Fail)
    </LegendItem>
  );
}
