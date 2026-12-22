import { LegendItem } from '@/components/common/LegendItem';
import { getLargeCounterTone } from '@/lib/habit-meta';
import { cn } from '@/lib/utils';

const LEVELS = [1, 2, 3, 4] as const;

export function LargeCounterScale() {
  return (
    <LegendItem
      testId="large-counter-scale"
      marker={LEVELS.map((lvl) => (
        <span
          key={lvl}
          className={cn('h-3 w-3 rounded border', getLargeCounterTone(lvl, 4).cellClass)}
          aria-hidden="true"
        />
      ))}
    >
      Niedrig → Hoch (Fail &gt; 0)
    </LegendItem>
  );
}
