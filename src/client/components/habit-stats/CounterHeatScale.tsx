import type { HabitType } from '@shared/schemas';
import { LegendItem } from '@/components/common/LegendItem';
import { COUNTER_FAIL_CELL_CLASSES } from './heat-cell-styles';
import { LegendSwatch } from './LegendSwatch';

type Props = {
  habitType: HabitType;
};

const LEVELS = [1, 2, 3, 4] as const;

export function CounterHeatScale({ habitType }: Props) {
  return (
    <LegendItem
      testId="counter-heat-scale"
      marker={
        <span className="inline-flex gap-[2px]" aria-hidden="true">
          {LEVELS.map((level) => (
            <LegendSwatch key={level} className={COUNTER_FAIL_CELL_CLASSES[level]} />
          ))}
        </span>
      }
    >
      {habitType === 'small_counter' ? 'Fail 1× … 4+×' : 'Fail niedrig → hoch'}
    </LegendItem>
  );
}
