import type { HabitDto } from '@shared/schemas';
import { getHabitDayLabel, getHabitDayState } from '@/lib/habit-day-state';
import type { CalendarEntries } from '@/components/history/types';
import { getHeatCellClass } from './heat-cell-styles';
import { HeatCell } from './HeatCell';
import { HeatmapMonthLabel } from './HeatmapMonthLabel';

type Props = {
  habit: HabitDto;
  dates: string[];
  monthLabel: string | null;
  entriesByDate: CalendarEntries;
  todayKey: string;
  maxCount: number;
  range: { from: string; to: string };
  onSelectDay?: (dateKey: string) => void;
};

export function HeatmapColumn({
  habit,
  dates,
  monthLabel,
  entriesByDate,
  todayKey,
  maxCount,
  range,
  onSelectDay,
}: Props) {
  return (
    <div className="contents" data-testid="heatmap-column">
      <HeatmapMonthLabel label={monthLabel} />
      {dates.map((dateKey) => {
        const entry = entriesByDate[dateKey]?.find((item) => item.habitId === habit.id);
        const state = getHabitDayState(habit, entry, dateKey, todayKey);
        const isHidden = dateKey < range.from || dateKey > range.to;
        const isSelectable = onSelectDay && state.kind !== 'future' && state.kind !== 'inactive';
        return (
          <HeatCell
            key={dateKey}
            className={getHeatCellClass(state, habit.color, habit.habitType, maxCount)}
            label={getHabitDayLabel(habit, entry, state, dateKey)}
            isToday={dateKey === todayKey}
            isHidden={isHidden}
            onSelect={isSelectable ? () => onSelectDay(dateKey) : undefined}
          />
        );
      })}
    </div>
  );
}
