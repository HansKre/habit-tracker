import { useLayoutEffect, useMemo, useRef } from 'react';
import type { HabitDto } from '@shared/schemas';
import { buildWeekColumnsBetween } from '@shared/stats';
import type { CalendarEntries } from '@/components/history/types';
import { HabitHeatmap } from './HabitHeatmap';
import { HeatmapLegend } from './HeatmapLegend';
import { SectionCard } from './SectionCard';

type Props = {
  habit: HabitDto;
  year: number;
  entriesByDate: CalendarEntries;
  todayKey: string;
  referenceDate: string;
  maxCount: number;
  onSelectDay: (dateKey: string) => void;
};

export function HabitYearHeatmap({
  habit,
  year,
  entriesByDate,
  todayKey,
  referenceDate,
  maxCount,
  onSelectDay,
}: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const range = useMemo(() => ({ from: `${year}-01-01`, to: `${year}-12-31` }), [year]);
  const columns = useMemo(
    () => buildWeekColumnsBetween(range.from, referenceDate),
    [range.from, referenceDate],
  );

  // Most recent weeks matter most: start scrolled to the end on narrow screens.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollLeft = el.scrollWidth;
    }
  }, [columns]);

  return (
    <SectionCard title={`Verlauf ${year}`} testId="habit-year-heatmap">
      <div ref={scrollRef} className="overflow-x-auto pb-2" data-testid="habit-year-heatmap-scroll">
        <div className="w-max">
          <HabitHeatmap
            habit={habit}
            columns={columns}
            range={range}
            entriesByDate={entriesByDate}
            todayKey={todayKey}
            maxCount={maxCount}
            sizing="fixed"
            onSelectDay={onSelectDay}
          />
        </div>
      </div>
      <HeatmapLegend habit={habit} />
    </SectionCard>
  );
}
