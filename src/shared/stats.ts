import type { EntryStatus, HabitDayCellDto, HabitEntryDto, HabitStatsDto } from './schemas';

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
