import type { HabitDto } from '@shared/schemas';
import { isCounterHabitType } from '@shared/stats';
import { LegendItem } from '@/components/common/LegendItem';
import {
  MISSED_CELL_CLASS,
  SUCCESS_CELL_CLASS,
  SUPER_FAIL_CELL_CLASS,
  UNTRACKED_CELL_CLASS,
} from './heat-cell-styles';
import { CounterHeatScale } from './CounterHeatScale';
import { LegendSwatch } from './LegendSwatch';

type Props = {
  habit: Pick<HabitDto, 'habitType'>;
};

export function HeatmapLegend({ habit }: Props) {
  const isCounter = isCounterHabitType(habit.habitType);
  return (
    <div
      className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-muted-foreground"
      data-testid="heatmap-legend"
    >
      <LegendItem marker={<LegendSwatch className={SUCCESS_CELL_CLASS} />}>
        {isCounter ? '0 (Erfolg)' : 'Erfolg'}
      </LegendItem>
      {isCounter ? (
        <CounterHeatScale habitType={habit.habitType} />
      ) : (
        <>
          <LegendItem marker={<LegendSwatch className={MISSED_CELL_CLASS} />}>
            Nicht erfolgreich
          </LegendItem>
          <LegendItem marker={<LegendSwatch className={SUPER_FAIL_CELL_CLASS} />}>
            Super-Fail
          </LegendItem>
        </>
      )}
      <LegendItem marker={<LegendSwatch className={UNTRACKED_CELL_CLASS} />}>
        Nicht erfasst
      </LegendItem>
    </div>
  );
}
