import {
  MIN_TRACKING_DATE,
  type CalendarEntryDto,
  type EntryStatus,
  type HabitDto,
  type HabitType,
} from './schemas';

const MS_PER_DAY = 86_400_000;

export function parseDateKeyToUtcMs(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

export function formatUtcMsToDateKey(utcMs: number): string {
  const date = new Date(utcMs);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatLocalDateKeyFromMs(ms: number): string {
  return formatLocalDateKey(new Date(ms));
}

export function getUtcDateKey(date: Date = new Date()): string {
  return formatUtcMsToDateKey(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  return formatUtcMsToDateKey(parseDateKeyToUtcMs(dateKey) + deltaDays * MS_PER_DAY);
}

export function diffDaysBetween(fromDateKey: string, toDateKey: string): number {
  return Math.round((parseDateKeyToUtcMs(toDateKey) - parseDateKeyToUtcMs(fromDateKey)) / MS_PER_DAY);
}

export function getEffectiveCount(
  entry: { status: EntryStatus; count?: number | null } | null | undefined,
): number | null {
  if (!entry) {
    return null;
  }
  if (typeof entry.count === 'number') {
    return entry.count;
  }
  return entry.status === 'success' ? 0 : 1;
}

export function isCounterHabitType(habitType: HabitType): boolean {
  return habitType === 'small_counter' || habitType === 'large_counter';
}

/** First day a counter habit counts as implicitly fulfilled: its creation day (≥ MIN_TRACKING_DATE). */
function getImplicitCounterStartDate(
  habit: Pick<HabitDto, 'createdAt'>,
  formatDateFromMs: (ms: number) => string,
): string {
  const createdDate = formatDateFromMs(habit.createdAt);
  return createdDate > MIN_TRACKING_DATE ? createdDate : MIN_TRACKING_DATE;
}

export function isImplicitCounterSuccessDate(
  habit: Pick<HabitDto, 'habitType' | 'archivedAt' | 'createdAt'>,
  dateKey: string,
  todayKey: string,
  formatDateFromMs: (ms: number) => string = formatUtcMsToDateKey,
): boolean {
  if (
    !isCounterHabitType(habit.habitType) ||
    dateKey < getImplicitCounterStartDate(habit, formatDateFromMs) ||
    dateKey > todayKey
  ) {
    return false;
  }
  if (habit.archivedAt !== null) {
    const archivedDate = formatDateFromMs(habit.archivedAt);
    if (dateKey > archivedDate) {
      return false;
    }
  }
  return true;
}

export function clampTrackingDate(
  dateKey: string,
  maxDateKey: string,
  minDateKey: string = MIN_TRACKING_DATE,
): string {
  if (minDateKey > maxDateKey) {
    return maxDateKey;
  }
  if (dateKey < minDateKey) {
    return minDateKey;
  }
  if (dateKey > maxDateKey) {
    return maxDateKey;
  }
  return dateKey;
}

export function getDaysInMonth(year: number, monthIndex0: number): number {
  return new Date(Date.UTC(year, monthIndex0 + 1, 0)).getUTCDate();
}

export function getMonthWeekdayOffsetMondayFirst(year: number, monthIndex0: number): number {
  const utcDay = new Date(Date.UTC(year, monthIndex0, 1)).getUTCDay();
  return (utcDay + 6) % 7;
}

export function buildMonthDateKeys(year: number, monthIndex0: number): string[] {
  const days = getDaysInMonth(year, monthIndex0);
  const monthStr = String(monthIndex0 + 1).padStart(2, '0');
  const result: string[] = [];
  for (let day = 1; day <= days; day++) {
    result.push(`${year}-${monthStr}-${String(day).padStart(2, '0')}`);
  }
  return result;
}

export function buildDateRange(fromDateKey: string, toDateKey: string): string[] {
  if (fromDateKey > toDateKey) {
    return [];
  }
  const result: string[] = [];
  let cursor = fromDateKey;
  while (cursor <= toDateKey) {
    result.push(cursor);
    cursor = shiftDateKey(cursor, 1);
  }
  return result;
}

export function buildDescendingDatePage(
  cursorDate: string,
  limit: number,
  minDate: string = MIN_TRACKING_DATE,
): { dates: string[]; nextCursor: string | null } {
  if (cursorDate < minDate || limit <= 0) {
    return { dates: [], nextCursor: null };
  }

  const dates: string[] = [];
  let cursor = cursorDate;
  while (dates.length < limit && cursor >= minDate) {
    dates.push(cursor);
    cursor = shiftDateKey(cursor, -1);
  }

  const oldestDate = dates[dates.length - 1];
  const nextCursor = oldestDate && oldestDate > minDate ? shiftDateKey(oldestDate, -1) : null;
  return { dates, nextCursor };
}

export interface YearDayStatsDto {
  elapsedDays: number;
  trackedDays: number;
  untrackedDays: number;
  totalEntries: number;
  successEntries: number;
  missedEntries: number;
  superFailEntries: number;
  successRate: number;
  allCompletedDays: number;
}

export function calculateYearDayStats(
  year: number,
  todayKey: string,
  entriesByDate: Record<string, ReadonlyArray<{ habitId: string; status: EntryStatus }>>,
  activeHabitIds: ReadonlySet<string>,
): YearDayStatsDto {
  const start = `${year}-01-01`;
  const yearEnd = `${year}-12-31`;
  const end = todayKey < yearEnd ? todayKey : yearEnd;

  if (end < start) {
    return {
      elapsedDays: 0,
      trackedDays: 0,
      untrackedDays: 0,
      totalEntries: 0,
      successEntries: 0,
      missedEntries: 0,
      superFailEntries: 0,
      successRate: 0,
      allCompletedDays: 0,
    };
  }

  const dates = buildDateRange(start, end);
  let trackedDays = 0;
  let totalEntries = 0;
  let successEntries = 0;
  let missedEntries = 0;
  let superFailEntries = 0;
  let allCompletedDays = 0;

  for (const date of dates) {
    const entries = entriesByDate[date];
    if (!entries || entries.length === 0) {
      continue;
    }

    trackedDays += 1;
    const daySuccessHabitIds: Set<string> | null = activeHabitIds.size > 0 ? new Set() : null;

    for (const entry of entries) {
      totalEntries += 1;
      if (entry.status === 'success') {
        successEntries += 1;
        if (daySuccessHabitIds && activeHabitIds.has(entry.habitId)) {
          daySuccessHabitIds.add(entry.habitId);
        }
      } else if (entry.status === 'super_fail') {
        superFailEntries += 1;
      } else {
        missedEntries += 1;
      }
    }

    if (daySuccessHabitIds && daySuccessHabitIds.size === activeHabitIds.size) {
      allCompletedDays += 1;
    }
  }

  const elapsedDays = dates.length;
  const untrackedDays = elapsedDays - trackedDays;
  const successRate = totalEntries > 0 ? Math.round((successEntries / totalEntries) * 100) : 0;

  return {
    elapsedDays,
    trackedDays,
    untrackedDays,
    totalEntries,
    successEntries,
    missedEntries,
    superFailEntries,
    successRate,
    allCompletedDays,
  };
}

export interface WinningStreakDto {
  startDate: string;
  endDate: string;
  length: number;
  isCurrent: boolean;
  isLongest: boolean;
}

export interface HabitWinningStreaksDto {
  habitId: string;
  currentStreak: number;
  longestStreak: number;
  totalSuccessDays: number;
  streaks: WinningStreakDto[];
}

export function calculateHabitWinningStreaks(
  habitId: string,
  entriesByDate: Record<string, ReadonlyArray<{ habitId: string; status: EntryStatus }>>,
  referenceDate: string,
): HabitWinningStreaksDto {
  const successDates: string[] = [];
  let referenceDayStatus: EntryStatus | null = null;

  for (const [date, entries] of Object.entries(entriesByDate)) {
    if (date > referenceDate) {
      continue;
    }
    const match = entries.find((entry) => entry.habitId === habitId);
    if (!match) {
      continue;
    }
    if (date === referenceDate) {
      referenceDayStatus = match.status;
    }
    if (match.status === 'success') {
      successDates.push(date);
    }
  }

  successDates.sort();

  if (successDates.length === 0) {
    return {
      habitId,
      currentStreak: 0,
      longestStreak: 0,
      totalSuccessDays: 0,
      streaks: [],
    };
  }

  const rawRuns: Array<{ startDate: string; endDate: string; length: number }> = [];
  let runStart = successDates[0]!;
  let runEnd = successDates[0]!;
  let runLength = 1;

  for (let i = 1; i < successDates.length; i++) {
    const curr = successDates[i]!;
    if (shiftDateKey(runEnd, 1) === curr) {
      runEnd = curr;
      runLength += 1;
    } else {
      rawRuns.push({ startDate: runStart, endDate: runEnd, length: runLength });
      runStart = curr;
      runEnd = curr;
      runLength = 1;
    }
  }
  rawRuns.push({ startDate: runStart, endDate: runEnd, length: runLength });

  let longestStreak = 0;
  for (const run of rawRuns) {
    if (run.length > longestStreak) {
      longestStreak = run.length;
    }
  }

  const yesterday = shiftDateKey(referenceDate, -1);
  const brokenToday = referenceDayStatus === 'missed' || referenceDayStatus === 'super_fail';
  let currentStreak = 0;

  const streaks: WinningStreakDto[] = rawRuns.map((run) => {
    const isCurrent =
      run.endDate === referenceDate || (run.endDate === yesterday && !brokenToday);
    if (isCurrent) {
      currentStreak = run.length;
    }
    return {
      startDate: run.startDate,
      endDate: run.endDate,
      length: run.length,
      isCurrent,
      isLongest: longestStreak > 0 && run.length === longestStreak,
    };
  });

  return {
    habitId,
    currentStreak,
    longestStreak,
    totalSuccessDays: successDates.length,
    streaks,
  };
}

export interface HabitCounterMonthSummaryDto {
  monthIndex0: number;
  total: number;
  failDays: number;
  zeroDays: number;
  max: number;
}

export interface HabitCounterSummaryDto {
  habitId: string;
  trackedDays: number;
  zeroDays: number;
  failDays: number;
  totalCount: number;
  maxCount: number;
  maxCountDate: string | null;
  avgOnFailDays: number;
  avgPerTrackedDay: number;
  monthly: HabitCounterMonthSummaryDto[];
  smallBuckets: {
    zero: number;
    one: number;
    two: number;
    three: number;
    fourPlus: number;
  };
  failEntries: Array<{ date: string; count: number }>;
}

export function calculateHabitCounterSummary(
  habitId: string,
  year: number,
  entriesByDate: Record<
    string,
    ReadonlyArray<{ habitId: string; status: EntryStatus; count?: number | null }>
  >,
  referenceDate: string,
): HabitCounterSummaryDto {
  const yearPrefix = `${year}-`;
  const monthly: HabitCounterMonthSummaryDto[] = Array.from({ length: 12 }, (_, idx) => ({
    monthIndex0: idx,
    total: 0,
    failDays: 0,
    zeroDays: 0,
    max: 0,
  }));

  const smallBuckets = {
    zero: 0,
    one: 0,
    two: 0,
    three: 0,
    fourPlus: 0,
  };

  let trackedDays = 0;
  let zeroDays = 0;
  let failDays = 0;
  let totalCount = 0;
  let maxCount = 0;
  let maxCountDate: string | null = null;
  const failEntries: Array<{ date: string; count: number }> = [];

  const dates = Object.keys(entriesByDate).sort();
  for (const date of dates) {
    if (!date.startsWith(yearPrefix) || date > referenceDate) {
      continue;
    }
    const entries = entriesByDate[date];
    if (!entries) {
      continue;
    }
    const match = entries.find((entry) => entry.habitId === habitId);
    if (!match) {
      continue;
    }

    const effectiveCount = getEffectiveCount(match);
    if (effectiveCount === null) {
      continue;
    }

    trackedDays += 1;
    totalCount += effectiveCount;

    const monthIdx = Number(date.slice(5, 7)) - 1;
    const monthRow = monthly[monthIdx];

    if (effectiveCount === 0) {
      zeroDays += 1;
      smallBuckets.zero += 1;
      if (monthRow) {
        monthRow.zeroDays += 1;
      }
    } else {
      failDays += 1;
      failEntries.push({ date, count: effectiveCount });
      if (effectiveCount === 1) {
        smallBuckets.one += 1;
      } else if (effectiveCount === 2) {
        smallBuckets.two += 1;
      } else if (effectiveCount === 3) {
        smallBuckets.three += 1;
      } else {
        smallBuckets.fourPlus += 1;
      }

      if (effectiveCount > maxCount) {
        maxCount = effectiveCount;
        maxCountDate = date;
      }
      if (monthRow) {
        monthRow.total += effectiveCount;
        monthRow.failDays += 1;
        if (effectiveCount > monthRow.max) {
          monthRow.max = effectiveCount;
        }
      }
    }
  }

  const avgOnFailDays = failDays > 0 ? Math.round((totalCount / failDays) * 10) / 10 : 0;
  const avgPerTrackedDay = trackedDays > 0 ? Math.round((totalCount / trackedDays) * 10) / 10 : 0;

  return {
    habitId,
    trackedDays,
    zeroDays,
    failDays,
    totalCount,
    maxCount,
    maxCountDate,
    avgOnFailDays,
    avgPerTrackedDay,
    monthly,
    smallBuckets,
    failEntries,
  };
}

export function expandImplicitCounterEntries(
  habits: ReadonlyArray<Pick<HabitDto, 'id' | 'habitType' | 'archivedAt' | 'createdAt'>>,
  entriesByDate: Record<string, ReadonlyArray<CalendarEntryDto>>,
  fromDateKey: string,
  toDateKey: string,
  todayKey: string,
  formatDateFromMs: (ms: number) => string = formatUtcMsToDateKey,
): Record<string, CalendarEntryDto[]> {
  const expanded: Record<string, CalendarEntryDto[]> = {};
  for (const [date, entries] of Object.entries(entriesByDate)) {
    expanded[date] = [...entries];
  }

  const effectiveFrom = fromDateKey < MIN_TRACKING_DATE ? MIN_TRACKING_DATE : fromDateKey;
  const effectiveTo = toDateKey > todayKey ? todayKey : toDateKey;
  if (effectiveFrom > effectiveTo) {
    return expanded;
  }

  for (const habit of habits) {
    if (!isCounterHabitType(habit.habitType)) {
      continue;
    }
    const createdStart = getImplicitCounterStartDate(habit, formatDateFromMs);
    const habitStart = createdStart > effectiveFrom ? createdStart : effectiveFrom;
    const archivedDate =
      habit.archivedAt !== null ? formatDateFromMs(habit.archivedAt) : null;
    const habitEnd =
      archivedDate !== null && archivedDate < effectiveTo ? archivedDate : effectiveTo;

    if (habitStart > habitEnd) {
      continue;
    }

    for (const date of buildDateRange(habitStart, habitEnd)) {
      const list = expanded[date] ?? [];
      if (!list.some((entry) => entry.habitId === habit.id)) {
        list.push({
          habitId: habit.id,
          status: 'success',
          count: 0,
          note: null,
        });
        expanded[date] = list;
      }
    }
  }

  return expanded;
}
