import type { HabitType } from '@shared/schemas';
import { LegendItem } from '@/components/common/LegendItem';
import { UntrackedLegendItem } from '@/components/common/UntrackedLegendItem';
import { SmallCounterScale } from './SmallCounterScale';
import { LargeCounterScale } from './LargeCounterScale';

type Props = {
  habitType: HabitType;
};

/** Legend while a counter habit is highlighted (cells show its heat). */
export function CounterHeatLegend({ habitType }: Props) {
  return (
    <div
      className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground"
      data-testid="counter-heat-legend"
    >
      <LegendItem
        marker={
          <span
            className="h-3 w-3 rounded border border-emerald-500/50 bg-emerald-500/15"
            aria-hidden="true"
          />
        }
      >
        0 = Erfolg
      </LegendItem>
      {habitType === 'small_counter' ? <SmallCounterScale /> : <LargeCounterScale />}
      <UntrackedLegendItem />
    </div>
  );
}
