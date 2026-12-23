import { MIN_TRACKING_DATE, type CalendarEntryDto, type HabitDto } from '@shared/schemas';
import {
  formatLocalDateKeyFromMs,
  getEffectiveCount,
  getTrackingStartDate,
  isCounterHabitType,
  isHabitActiveOnDate,
} from '@shared/stats';
import { formatShortDate } from './date-format';
import { getEntryStatusLabel } from './entry-status';

export type HabitDayKind =
  'success' | 'missed' | 'super_fail' | 'counter' | 'untracked' | 'inactive' | 'future';

export type HabitDayState = {
  kind: HabitDayKind;
  /** Counter value for `counter` days, otherwise 0. */
  count: number;
};

type DayHabit = Pick<HabitDto, 'habitType' | 'archivedAt' | 'trackingStartDate'>;

/** Visual state of one habit on one day, as shown in heatmaps. */
export function getHabitDayState(
  habit: DayHabit,
  entry: CalendarEntryDto | undefined,
  dateKey: string,
  todayKey: string,
  formatDateFromMs: (ms: number) => string = formatLocalDateKeyFromMs,
): HabitDayState {
  if (dateKey > todayKey) {
    return { kind: 'future', count: 0 };
  }
  if (dateKey < MIN_TRACKING_DATE || dateKey < getTrackingStartDate(habit)) {
    return { kind: 'inactive', count: 0 };
  }
  if (!entry) {
    const isActive = isHabitActiveOnDate(habit, dateKey, formatDateFromMs);
    return { kind: isActive ? 'untracked' : 'inactive', count: 0 };
  }
  if (isCounterHabitType(habit.habitType)) {
    const count = getEffectiveCount(entry) ?? 0;
    return count > 0 ? { kind: 'counter', count } : { kind: 'success', count: 0 };
  }
  return { kind: entry.status, count: 0 };
}

const EMPTY_STATE_LABELS: Record<'untracked' | 'inactive' | 'future', string> = {
  untracked: 'Nicht erfasst',
  inactive: 'Nicht aktiv',
  future: 'Zukunft',
};

/** e.g. "05.01.2026 · Erledigt" */
export function getHabitDayLabel(
  habit: Pick<HabitDto, 'habitType'>,
  entry: CalendarEntryDto | undefined,
  state: HabitDayState,
  dateKey: string,
): string {
  const status =
    state.kind === 'untracked' || state.kind === 'inactive' || state.kind === 'future'
      ? EMPTY_STATE_LABELS[state.kind]
      : getEntryStatusLabel(habit.habitType, entry ?? { status: 'success', count: 0 });
  return `${formatShortDate(dateKey)} · ${status}`;
}
