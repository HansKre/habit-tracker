import { useMemo } from 'react';
import type { HabitDto } from '@shared/schemas';
import { buildWeekColumns } from '@shared/stats';
import type { CalendarEntries } from '@/components/history/types';
import { HabitHeatmap } from './HabitHeatmap';

type Props = {
  habit: HabitDto;
  entriesByDate: CalendarEntries;
  todayKey: string;
  referenceDate: string;
  maxCount: number;
};

export const OVERVIEW_WEEKS = 13;

export function HabitWeekHeatmap({
  habit,
  entriesByDate,
  todayKey,
  referenceDate,
  maxCount,
}: Props) {
  const columns = useMemo(() => buildWeekColumns(referenceDate, OVERVIEW_WEEKS), [referenceDate]);
  const range = useMemo(
    () => ({ from: columns[0]?.[0] ?? referenceDate, to: referenceDate }),
    [columns, referenceDate],
  );

  return (
    <div data-testid="habit-week-heatmap">
      <HabitHeatmap
        habit={habit}
        columns={columns}
        range={range}
        entriesByDate={entriesByDate}
        todayKey={todayKey}
        maxCount={maxCount}
        sizing="fluid"
      />
    </div>
  );
}
