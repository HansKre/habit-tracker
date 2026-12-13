import {
  MIN_TRACKING_DATE,
  type EntryStatus,
  type HabitDayCellDto,
  type HabitEntryDto,
  type HabitStatsDto,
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

export function getUtcDateKey(date: Date = new Date()): string {
  return formatUtcMsToDateKey(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  return formatUtcMsToDateKey(parseDateKeyToUtcMs(dateKey) + deltaDays * MS_PER_DAY);
}

export function diffDaysBetween(fromDateKey: string, toDateKey: string): number {
  return Math.round((parseDateKeyToUtcMs(toDateKey) - parseDateKeyToUtcMs(fromDateKey)) / MS_PER_DAY);
}

export function buildLastNDays(referenceDate: string, days: number): string[] {
  const result: string[] = [];
  for (let offset = days - 1; offset >= 0; offset--) {
    result.push(shiftDateKey(referenceDate, -offset));
  }
  return result;
}

export function calculateCurrentStreak(
  statusByDate: ReadonlyMap<string, EntryStatus>,
  referenceDate: string,
): number {
  const todayStatus = statusByDate.get(referenceDate);
  if (todayStatus === 'missed') {
    return 0;
  }

  let cursor = todayStatus === 'success' ? referenceDate : shiftDateKey(referenceDate, -1);
  let streak = 0;

  while (statusByDate.get(cursor) === 'success') {
    streak += 1;
    cursor = shiftDateKey(cursor, -1);
  }

  return streak;
}

export function calculateLongestStreak(entries: ReadonlyArray<Pick<HabitEntryDto, 'date' | 'status'>>): number {
  const successDates = Array.from(
    new Set(entries.filter((entry) => entry.status === 'success').map((entry) => entry.date)),
  ).sort();

  if (successDates.length === 0) {
    return 0;
  }

  let longest = 1;
  let current = 1;

  for (let i = 1; i < successDates.length; i++) {
    const prev = successDates[i - 1];
    const curr = successDates[i];
    if (prev && curr && shiftDateKey(prev, 1) === curr) {
      current += 1;
      if (current > longest) {
        longest = current;
      }
    } else {
      current = 1;
    }
  }

  return longest;
}

export function calculateHabitStats(
  entries: ReadonlyArray<Pick<HabitEntryDto, 'date' | 'status' | 'note'>>,
  referenceDate: string,
  createdAtMs: number,
  windowDays = 30,
): { days: HabitDayCellDto[]; stats: HabitStatsDto } {
  const statusByDate = new Map<string, EntryStatus>();
  const noteByDate = new Map<string, string | null>();

  for (const entry of entries) {
    statusByDate.set(entry.date, entry.status);
    noteByDate.set(entry.date, entry.note ?? null);
  }

  const dateList = buildLastNDays(referenceDate, windowDays);
  const days: HabitDayCellDto[] = dateList.map((date) => ({
    date,
    status: statusByDate.get(date) ?? 'open',
    note: noteByDate.get(date) ?? null,
  }));

  const completedDays30 = days.filter((d) => d.status === 'success').length;
  const missedDays30 = days.filter((d) => d.status === 'missed').length;

  const createdDateKey = formatUtcMsToDateKey(createdAtMs);
  const daysSinceCreation = Math.max(1, diffDaysBetween(createdDateKey, referenceDate) + 1);
  const trackedWindowDays = Math.min(windowDays, daysSinceCreation);

  const successRate30Days = Math.min(
    100,
    Math.round((completedDays30 / trackedWindowDays) * 100),
  );

  return {
    days,
    stats: {
      currentStreak: calculateCurrentStreak(statusByDate, referenceDate),
      longestStreak: calculateLongestStreak(entries),
      successRate30Days,
      completedDays30,
      missedDays30,
      trackedWindowDays,
    },
  };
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

export interface YearDayStatsDto {
  elapsedDays: number;
  trackedDays: number;
  untrackedDays: number;
  totalEntries: number;
  successEntries: number;
  missedEntries: number;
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
      successRate: 0,
      allCompletedDays: 0,
    };
  }

  const dates = buildDateRange(start, end);
  let trackedDays = 0;
  let totalEntries = 0;
  let successEntries = 0;
  let missedEntries = 0;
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
    successRate,
    allCompletedDays,
  };
}
