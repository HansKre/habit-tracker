import { LegendItem } from '@/components/common/LegendItem';
import {
  COUNTER_FAIL_CELL_CLASSES,
  MISSED_CELL_CLASS,
  SUCCESS_CELL_CLASS,
  SUPER_FAIL_CELL_CLASS,
  UNTRACKED_CELL_CLASS,
} from './heat-cell-styles';
import { LegendSwatch } from './LegendSwatch';

export function OverviewLegend() {
  return (
    <div
      className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground"
      data-testid="overview-legend"
    >
      <LegendItem marker={<LegendSwatch className={SUCCESS_CELL_CLASS} />}>
        Erfolg / Zähler = 0
      </LegendItem>
      <LegendItem
        marker={
          <span className="inline-flex gap-[2px]">
            <LegendSwatch className={COUNTER_FAIL_CELL_CLASSES[1]} />
            <LegendSwatch className={MISSED_CELL_CLASS} />
            <LegendSwatch className={COUNTER_FAIL_CELL_CLASSES[4]} />
          </span>
        }
      >
        Fail / Zähler &gt; 0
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
