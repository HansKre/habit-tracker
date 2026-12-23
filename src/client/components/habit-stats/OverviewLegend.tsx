import { LegendItem } from '@/components/common/LegendItem';
import {
  COUNTER_FAIL_CELL_CLASSES,
  MISSED_CELL_CLASS,
  SUPER_FAIL_CELL_CLASS,
  UNTRACKED_CELL_CLASS,
} from './heat-cell-styles';
import { LegendSwatch } from './LegendSwatch';

const SUCCESS_SWATCHES = ['bg-emerald-500', 'bg-sky-500', 'bg-violet-500'] as const;

export function OverviewLegend() {
  return (
    <div
      className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground"
      data-testid="overview-legend"
    >
      <LegendItem
        marker={
          <span className="inline-flex gap-[2px]">
            {SUCCESS_SWATCHES.map((swatch) => (
              <LegendSwatch key={swatch} className={swatch} />
            ))}
          </span>
        }
      >
        Erledigt (Habit-Farbe)
      </LegendItem>
      <LegendItem
        marker={
          <span className="inline-flex gap-[2px]">
            <LegendSwatch className={MISSED_CELL_CLASS} />
            <LegendSwatch className={COUNTER_FAIL_CELL_CLASSES[4]} />
          </span>
        }
      >
        Nicht erfolgreich / Zähler &gt; 0
      </LegendItem>
      <LegendItem marker={<LegendSwatch className={SUPER_FAIL_CELL_CLASS} />}>
        Super-Fail
      </LegendItem>
      <LegendItem marker={<LegendSwatch className={UNTRACKED_CELL_CLASS} />}>
        Nicht erfasst
      </LegendItem>
    </div>
  );
}
