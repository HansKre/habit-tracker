import { useMemo } from 'react';
import type { HabitDto } from '@shared/schemas';
import type { CalendarEntries } from '@/components/history/types';
import { getColumnMonthLabels } from './heatmap-columns';
import { HeatmapColumn } from './HeatmapColumn';
import { HeatmapWeekdayLabels } from './HeatmapWeekdayLabels';

type Props = {
  habit: HabitDto;
  columns: string[][];
  /** Days outside this range stay invisible. */
  range: { from: string; to: string };
  entriesByDate: CalendarEntries;
  todayKey: string;
  maxCount: number;
  /** `fluid` stretches columns to the container, `fixed` uses small fixed squares. */
  sizing: 'fluid' | 'fixed';
  onSelectDay?: (dateKey: string) => void;
};

export function HabitHeatmap({
  habit,
  columns,
  range,
  entriesByDate,
  todayKey,
  maxCount,
  sizing,
  onSelectDay,
}: Props) {
  const monthLabels = useMemo(
    () => getColumnMonthLabels(columns, range.from),
    [columns, range.from],
  );
  const columnSize = sizing === 'fluid' ? 'minmax(0, 1fr)' : '0.8125rem';

  return (
    <div
      className="grid grid-flow-col gap-[3px]"
      style={{
        gridTemplateRows: 'auto repeat(7, auto)',
        gridTemplateColumns: `auto repeat(${columns.length}, ${columnSize})`,
      }}
      data-testid="habit-heatmap"
    >
      <HeatmapWeekdayLabels />
      {columns.map((dates, idx) => (
        <HeatmapColumn
          key={dates[0]}
          habit={habit}
          dates={dates}
          monthLabel={monthLabels[idx] ?? null}
          entriesByDate={entriesByDate}
          todayKey={todayKey}
          maxCount={maxCount}
          range={range}
          onSelectDay={onSelectDay}
        />
      ))}
    </div>
  );
}
