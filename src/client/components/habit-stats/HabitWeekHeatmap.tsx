import { useMemo } from 'react';
import type { HabitDto } from '@shared/schemas';
import { buildWeekColumnsBetween, shiftDateKey, shiftDateKeyByMonths } from '@shared/stats';
import type { CalendarEntries } from '@/components/history/types';
import { HabitHeatmap } from './HabitHeatmap';
import { HeatmapRangeLabel } from './HeatmapRangeLabel';

type Props = {
  habit: HabitDto;
  entriesByDate: CalendarEntries;
  todayKey: string;
  referenceDate: string;
  maxCount: number;
};

export const OVERVIEW_MONTHS = 3;

export function HabitWeekHeatmap({
  habit,
  entriesByDate,
  todayKey,
  referenceDate,
  maxCount,
}: Props) {
  const range = useMemo(
    () => ({
      from: shiftDateKey(shiftDateKeyByMonths(referenceDate, -OVERVIEW_MONTHS), 1),
      to: referenceDate,
    }),
    [referenceDate],
  );
  const columns = useMemo(() => buildWeekColumnsBetween(range.from, range.to), [range]);

  return (
    <div className="space-y-2" data-testid="habit-week-heatmap">
      <HeatmapRangeLabel months={OVERVIEW_MONTHS} from={range.from} to={range.to} />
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
