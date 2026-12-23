import { describe, expect, it } from 'vitest';
import {
  createHabitSchema,
  isValidDateKey,
  updateHabitSchema,
  upsertEntrySchema,
} from '@shared/schemas';
import {
  buildDateRange,
  buildDescendingDatePage,
  buildMonthDateKeys,
  buildWeekColumns,
  buildWeekColumnsBetween,
  calculateDayCompletion,
  calculateHabitSuccessRate,
  calculateHabitCounterSummary,
  calculateHabitWinningStreaks,
  calculateYearDayStats,
  clampTrackingDate,
  expandImplicitCounterEntries,
  getDaysInMonth,
  getEffectiveCount,
  getMonthWeekdayOffsetMondayFirst,
  isHabitActiveOnDate,
  isImplicitCounterSuccessDate,
  shiftDateKey,
} from '@shared/stats';

describe('shared schemas & date validation', () => {
  it('validates real calendar dates and rejects impossible dates', () => {
    expect(isValidDateKey('2026-11-23')).toBe(true);
    expect(isValidDateKey('2024-02-29')).toBe(true);
    expect(isValidDateKey('2025-02-29')).toBe(false);
    expect(isValidDateKey('2026-02-30')).toBe(false);
    expect(isValidDateKey('2026-13-01')).toBe(false);
    expect(isValidDateKey('23.11.2026')).toBe(false);
  });

  it('validates createHabitSchema and trims fields', () => {
    const valid = createHabitSchema.safeParse({
      name: '  Wasser trinken  ',
      description: '  2 Liter am Tag  ',
      icon: 'droplets',
      color: 'sky',
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.name).toBe('Wasser trinken');
      expect(valid.data.description).toBe('2 Liter am Tag');
    }

    const emptyName = createHabitSchema.safeParse({ name: '   ' });
    expect(emptyName.success).toBe(false);
  });

  it('requires at least one field on updateHabitSchema', () => {
    expect(updateHabitSchema.safeParse({}).success).toBe(false);
    expect(updateHabitSchema.safeParse({ archived: true }).success).toBe(true);
  });

  it('validates upsertEntrySchema', () => {
    expect(
      upsertEntrySchema.safeParse({
        date: '2026-11-23',
        status: 'success',
      }).success,
    ).toBe(true);

    expect(
      upsertEntrySchema.safeParse({
        date: '2026-11-23',
        status: 'super_fail',
      }).success,
    ).toBe(true);

    expect(
      upsertEntrySchema.safeParse({
        date: '2026-11-23',
        status: 'invalid',
      }).success,
    ).toBe(false);

    const omittedNote = upsertEntrySchema.safeParse({
      date: '2026-11-23',
      status: 'success',
    });
    expect(omittedNote.success).toBe(true);
    if (omittedNote.success) {
      expect(omittedNote.data.note).toBeUndefined();
    }

    const clearedNote = upsertEntrySchema.safeParse({
      date: '2026-11-23',
      status: 'success',
      note: '   ',
    });
    expect(clearedNote.success).toBe(true);
    if (clearedNote.success) {
      expect(clearedNote.data.note).toBeNull();
    }
  });

  it('validates habitType on create/update and count on upsertEntrySchema', () => {
    const smallHabit = createHabitSchema.safeParse({
      name: 'Süßigkeiten',
      habitType: 'small_counter',
    });
    expect(smallHabit.success).toBe(true);
    if (smallHabit.success) {
      expect(smallHabit.data.habitType).toBe('small_counter');
    }

    expect(
      createHabitSchema.safeParse({
        name: 'Test',
        habitType: 'invalid_type',
      }).success,
    ).toBe(false);

    expect(updateHabitSchema.safeParse({ habitType: 'large_counter' }).success).toBe(true);

    expect(
      upsertEntrySchema.safeParse({ date: '2026-11-23', status: 'success', count: 0 }).success,
    ).toBe(true);
    expect(
      upsertEntrySchema.safeParse({ date: '2026-11-23', status: 'missed', count: 350 }).success,
    ).toBe(true);
    expect(
      upsertEntrySchema.safeParse({ date: '2026-11-23', status: 'missed', count: -1 }).success,
    ).toBe(false);
    expect(
      upsertEntrySchema.safeParse({ date: '2026-11-23', status: 'missed', count: 2.5 }).success,
    ).toBe(false);
    expect(
      upsertEntrySchema.safeParse({ date: '2026-11-23', status: 'missed', count: 1_000_001 })
        .success,
    ).toBe(false);
  });
});

describe('streak and 30-day statistics calculation', () => {
  it('shifts dates across month and year boundaries accurately', () => {
    expect(shiftDateKey('2026-01-01', -1)).toBe('2025-12-31');
    expect(shiftDateKey('2024-03-01', -1)).toBe('2024-02-29');
  });

  it('computes winning streaks across year boundaries', () => {
    const entriesByDate = {
      '2026-12-30': [{ habitId: 'h', status: 'success' as const }],
      '2026-12-31': [{ habitId: 'h', status: 'success' as const }],
      '2027-01-01': [{ habitId: 'h', status: 'success' as const }],
      '2027-01-02': [{ habitId: 'h', status: 'success' as const }],
    };
    const result = calculateHabitWinningStreaks('h', entriesByDate, '2027-01-02');
    expect(result.currentStreak).toBe(4);
    expect(result.longestStreak).toBe(4);
    expect(result.streaks).toHaveLength(1);
    expect(result.streaks[0]?.startDate).toBe('2026-12-30');
  });
});

describe('day-based calendar and annual statistics helpers', () => {
  it('clamps tracking dates to [2026-01-01, today]', () => {
    expect(clampTrackingDate('2025-12-31', '2026-05-10')).toBe('2026-01-01');
    expect(clampTrackingDate('2026-05-11', '2026-05-10')).toBe('2026-05-10');
    expect(clampTrackingDate('2026-03-15', '2026-05-10')).toBe('2026-03-15');
  });

  it('computes month lengths, Monday-first offsets, and date ranges', () => {
    expect(getDaysInMonth(2026, 1)).toBe(28);
    expect(getDaysInMonth(2024, 1)).toBe(29);
    // 2026-01-01 is a Thursday -> Mon=0, Tue=1, Wed=2, Thu=3
    expect(getMonthWeekdayOffsetMondayFirst(2026, 0)).toBe(3);

    const janKeys = buildMonthDateKeys(2026, 0);
    expect(janKeys).toHaveLength(31);
    expect(janKeys[0]).toBe('2026-01-01');
    expect(janKeys[30]).toBe('2026-01-31');

    expect(buildDateRange('2026-01-30', '2026-02-02')).toEqual([
      '2026-01-30',
      '2026-01-31',
      '2026-02-01',
      '2026-02-02',
    ]);
  });

  it('calculates annual day-based stats excluding future days', () => {
    const activeHabitIds = new Set(['h1', 'h2']);
    const entriesByDate = {
      '2026-01-01': [
        { habitId: 'h1', status: 'success' as const },
        { habitId: 'h2', status: 'success' as const },
      ],
      '2026-01-03': [
        { habitId: 'h1', status: 'success' as const },
        { habitId: 'h2', status: 'missed' as const },
      ],
      '2026-01-04': [{ habitId: 'h1', status: 'super_fail' as const }],
      '2026-01-10': [{ habitId: 'h1', status: 'success' as const }],
    };

    const stats = calculateYearDayStats(2026, '2026-01-05', entriesByDate, activeHabitIds);
    expect(stats.elapsedDays).toBe(5);
    expect(stats.trackedDays).toBe(3);
    expect(stats.untrackedDays).toBe(2);
    expect(stats.totalEntries).toBe(5);
    expect(stats.successEntries).toBe(3);
    expect(stats.missedEntries).toBe(1);
    expect(stats.superFailEntries).toBe(1);
    expect(stats.successRate).toBe(60);
    expect(stats.allCompletedDays).toBe(1);
  });

  it('builds descending paginated date windows down to minDate', () => {
    const page1 = buildDescendingDatePage('2026-01-05', 3, '2026-01-01');
    expect(page1.dates).toEqual(['2026-01-05', '2026-01-04', '2026-01-03']);
    expect(page1.nextCursor).toBe('2026-01-02');

    const page2 = buildDescendingDatePage(page1.nextCursor ?? '', 3, '2026-01-01');
    expect(page2.dates).toEqual(['2026-01-02', '2026-01-01']);
    expect(page2.nextCursor).toBeNull();

    const beforeMin = buildDescendingDatePage('2025-12-31', 3, '2026-01-01');
    expect(beforeMin.dates).toEqual([]);
    expect(beforeMin.nextCursor).toBeNull();
  });

  it('computes winning streaks per habit including current and longest markers', () => {
    const entriesByDate = {
      '2026-01-01': [{ habitId: 'h1', status: 'success' as const }],
      '2026-01-02': [{ habitId: 'h1', status: 'success' as const }],
      '2026-01-03': [{ habitId: 'h1', status: 'success' as const }],
      '2026-01-04': [{ habitId: 'h1', status: 'missed' as const }],
      '2026-01-06': [{ habitId: 'h1', status: 'success' as const }],
      '2026-01-07': [{ habitId: 'h1', status: 'success' as const }],
      '2026-01-08': [{ habitId: 'h2', status: 'success' as const }],
    };

    // On 2026-01-08 h1 is open -> yesterday's streak (01-06..01-07) is still active
    const openToday = calculateHabitWinningStreaks('h1', entriesByDate, '2026-01-08');
    expect(openToday.longestStreak).toBe(3);
    expect(openToday.currentStreak).toBe(2);
    expect(openToday.totalSuccessDays).toBe(5);
    expect(openToday.streaks).toEqual([
      {
        startDate: '2026-01-01',
        endDate: '2026-01-03',
        length: 3,
        isCurrent: false,
        isLongest: true,
      },
      {
        startDate: '2026-01-06',
        endDate: '2026-01-07',
        length: 2,
        isCurrent: true,
        isLongest: false,
      },
    ]);

    // If reference day has super_fail for h1, current streak is broken
    const entriesWithBreak = {
      ...entriesByDate,
      '2026-01-08': [{ habitId: 'h1', status: 'super_fail' as const }],
    };
    const brokenToday = calculateHabitWinningStreaks('h1', entriesWithBreak, '2026-01-08');
    expect(brokenToday.currentStreak).toBe(0);
    expect(brokenToday.streaks[1]?.isCurrent).toBe(false);

    // Empty habit
    const empty = calculateHabitWinningStreaks('h3', entriesByDate, '2026-01-08');
    expect(empty.streaks).toEqual([]);
    expect(empty.longestStreak).toBe(0);
    expect(empty.currentStreak).toBe(0);
  });

  it('computes effective counts and yearly counter summary accurately', () => {
    expect(getEffectiveCount(null)).toBeNull();
    expect(getEffectiveCount({ status: 'success', count: 0 })).toBe(0);
    expect(getEffectiveCount({ status: 'missed', count: 350 })).toBe(350);
    expect(getEffectiveCount({ status: 'success', count: null })).toBe(0);
    expect(getEffectiveCount({ status: 'missed', count: null })).toBe(1);

    const entriesByDate = {
      '2026-01-02': [{ habitId: 'c1', status: 'success' as const, count: 0 }],
      '2026-01-03': [{ habitId: 'c1', status: 'missed' as const, count: 1 }],
      '2026-01-05': [{ habitId: 'c1', status: 'missed' as const, count: 3 }],
      '2026-02-10': [{ habitId: 'c1', status: 'missed' as const, count: 5 }],
      // After referenceDate -> must be ignored
      '2026-03-01': [{ habitId: 'c1', status: 'missed' as const, count: 99 }],
      // Different year -> must be ignored
      '2025-12-31': [{ habitId: 'c1', status: 'missed' as const, count: 10 }],
    };

    const summary = calculateHabitCounterSummary('c1', 2026, entriesByDate, '2026-02-28');
    expect(summary.trackedDays).toBe(4);
    expect(summary.zeroDays).toBe(1);
    expect(summary.failDays).toBe(3);
    expect(summary.totalCount).toBe(9);
    expect(summary.maxCount).toBe(5);
    expect(summary.maxCountDate).toBe('2026-02-10');
    expect(summary.avgOnFailDays).toBe(3);
    expect(summary.avgPerTrackedDay).toBe(2.3);
    expect(summary.smallBuckets).toEqual({
      zero: 1,
      one: 1,
      two: 0,
      three: 1,
      fourPlus: 1,
    });
    expect(summary.monthly[0]).toEqual({
      monthIndex0: 0,
      total: 4,
      failDays: 2,
      zeroDays: 1,
      max: 3,
    });
    expect(summary.monthly[1]).toEqual({
      monthIndex0: 1,
      total: 5,
      failDays: 1,
      zeroDays: 0,
      max: 5,
    });
    expect(summary.failEntries).toEqual([
      { date: '2026-01-03', count: 1 },
      { date: '2026-01-05', count: 3 },
      { date: '2026-02-10', count: 5 },
    ]);
  });

  it('treats both small_counter and large_counter habits as implicitly fulfilled (0 = success) starting at their tracking start date', () => {
    const trackingStartDate = '2026-05-02';
    const archivedAt = Date.UTC(2026, 4, 5, 18, 0, 0); // 2026-05-05

    const activeLarge = {
      id: 'lc-1',
      habitType: 'large_counter' as const,
      trackingStartDate,
      archivedAt: null,
    };
    const archivedLarge = {
      id: 'lc-2',
      habitType: 'large_counter' as const,
      trackingStartDate,
      archivedAt,
    };
    const smallHabit = {
      id: 'sc-1',
      habitType: 'small_counter' as const,
      trackingStartDate,
      archivedAt: null,
    };
    const commentHabit = {
      id: 'ch-1',
      habitType: 'comment' as const,
      trackingStartDate,
      archivedAt: null,
    };

    expect(isImplicitCounterSuccessDate(commentHabit, '2026-05-03', '2026-05-06')).toBe(false);
    expect(isImplicitCounterSuccessDate(smallHabit, '2025-12-31', '2026-05-06')).toBe(false);
    expect(isImplicitCounterSuccessDate(smallHabit, '2026-01-01', '2026-05-06')).toBe(false);
    expect(isImplicitCounterSuccessDate(smallHabit, '2026-05-01', '2026-05-06')).toBe(false);
    expect(isImplicitCounterSuccessDate(smallHabit, '2026-05-02', '2026-05-06')).toBe(true);
    expect(isImplicitCounterSuccessDate(smallHabit, '2026-05-03', '2026-05-06')).toBe(true);
    expect(isImplicitCounterSuccessDate(activeLarge, '2026-05-01', '2026-05-06')).toBe(false);
    expect(isImplicitCounterSuccessDate(activeLarge, '2026-05-02', '2026-05-06')).toBe(true);
    expect(isImplicitCounterSuccessDate(activeLarge, '2026-05-06', '2026-05-06')).toBe(true);
    expect(isImplicitCounterSuccessDate(activeLarge, '2026-05-07', '2026-05-06')).toBe(false);
    expect(isImplicitCounterSuccessDate(archivedLarge, '2026-05-05', '2026-05-06')).toBe(true);
    expect(isImplicitCounterSuccessDate(archivedLarge, '2026-05-06', '2026-05-06')).toBe(false);

    const legacyHabit = { ...smallHabit, trackingStartDate: '2025-06-01' };
    expect(isImplicitCounterSuccessDate(legacyHabit, '2025-12-31', '2026-05-06')).toBe(false);
    expect(isImplicitCounterSuccessDate(legacyHabit, '2026-01-01', '2026-05-06')).toBe(true);

    const rawEntries = {
      '2026-05-04': [
        { habitId: 'lc-1', status: 'missed' as const, count: 250, note: null },
        { habitId: 'sc-1', status: 'missed' as const, count: 2, note: 'Schokolade' },
      ],
    };

    const expanded = expandImplicitCounterEntries(
      [activeLarge, archivedLarge, smallHabit, commentHabit],
      rawEntries,
      '2025-12-31',
      '2026-05-10',
      '2026-05-06',
    );

    expect(expanded['2025-12-31']).toBeUndefined();

    const expandedMay = expandImplicitCounterEntries(
      [activeLarge, archivedLarge, smallHabit, commentHabit],
      rawEntries,
      '2026-05-01',
      '2026-05-10',
      '2026-05-06',
    );

    expect(expandedMay['2026-05-01']).toBeUndefined();
    expect(expandedMay['2026-05-02']).toEqual([
      { habitId: 'lc-1', status: 'success', count: 0, note: null },
      { habitId: 'lc-2', status: 'success', count: 0, note: null },
      { habitId: 'sc-1', status: 'success', count: 0, note: null },
    ]);
    expect(expandedMay['2026-05-04']).toEqual([
      { habitId: 'lc-1', status: 'missed', count: 250, note: null },
      { habitId: 'sc-1', status: 'missed', count: 2, note: 'Schokolade' },
      { habitId: 'lc-2', status: 'success', count: 0, note: null },
    ]);
    expect(expandedMay['2026-05-06']).toEqual([
      { habitId: 'lc-1', status: 'success', count: 0, note: null },
      { habitId: 'sc-1', status: 'success', count: 0, note: null },
    ]);

    const streaks = calculateHabitWinningStreaks('lc-1', expandedMay, '2026-05-06');
    expect(streaks.longestStreak).toBe(2);
    expect(streaks.currentStreak).toBe(2);
    expect(streaks.totalSuccessDays).toBe(4);

    const smallStreaks = calculateHabitWinningStreaks('sc-1', expandedMay, '2026-05-06');
    expect(smallStreaks.longestStreak).toBe(2);
    expect(smallStreaks.currentStreak).toBe(2);
    expect(smallStreaks.totalSuccessDays).toBe(4);

    const summary = calculateHabitCounterSummary('lc-1', 2026, expandedMay, '2026-05-06');
    expect(summary.trackedDays).toBe(5);
    expect(summary.zeroDays).toBe(4);
    expect(summary.failDays).toBe(1);
    expect(summary.totalCount).toBe(250);

    const yearStats = calculateYearDayStats(
      2026,
      '2026-05-06',
      expandedMay,
      new Set(['lc-1', 'sc-1']),
    );
    expect(yearStats.allCompletedDays).toBe(4);
  });
});

describe('login error messages', () => {
  it('ignores inherited keys like ?error=constructor', async () => {
    const { getLoginErrorMessage } = await import('@/lib/login-errors');
    expect(getLoginErrorMessage('constructor')).toBe('Anmeldung fehlgeschlagen.');
    expect(getLoginErrorMessage('__proto__')).toBe('Anmeldung fehlgeschlagen.');
    expect(getLoginErrorMessage('oauth_cancelled')).toContain('abgebrochen');
  });
});

describe('entry status labels', () => {
  it('labels comment and counter entries', async () => {
    const { getEntryStatusLabel } = await import('@/lib/entry-status');
    expect(getEntryStatusLabel('comment', { status: 'success' })).toBe('Erledigt');
    expect(getEntryStatusLabel('comment', { status: 'super_fail' })).toBe('Super-Fail');
    expect(getEntryStatusLabel('comment', { status: 'missed' })).toBe('Nicht erfolgreich');
    expect(getEntryStatusLabel('small_counter', { status: 'success', count: 0 })).toBe(
      '0 (Erfolg)',
    );
    expect(getEntryStatusLabel('small_counter', { status: 'missed', count: 3 })).toBe('3× Fail');
    expect(getEntryStatusLabel('large_counter', { status: 'missed', count: 1250 })).toMatch(
      /^1\.250 \(Fail\)$/,
    );
  });
});

describe('habit heatmap helpers', () => {
  it('builds Monday-first week columns ending with the week of the end date', () => {
    // 2027-01-06 is a Wednesday.
    const columns = buildWeekColumns('2027-01-06', 2);
    expect(columns).toHaveLength(2);
    expect(columns[0]).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ]);
    expect(columns[1]?.[0]).toBe('2027-01-04');
    expect(columns[1]?.[6]).toBe('2027-01-10');
    expect(buildWeekColumns('2027-01-06', 0)).toEqual([]);
  });

  it('covers a whole year with week columns including partial weeks', () => {
    const columns = buildWeekColumnsBetween('2026-01-01', '2026-12-31');
    expect(columns[0]?.[0]).toBe('2025-12-29');
    expect(columns.at(-1)).toContain('2026-12-31');
    expect(columns).toHaveLength(53);
    expect(columns.every((col) => col.length === 7)).toBe(true);
    expect(buildWeekColumnsBetween('2026-02-01', '2026-01-01')).toEqual([]);
  });

  it('calculates success rate over tracked days within a range', () => {
    const entries = {
      '2026-03-01': [{ habitId: 'a', status: 'success' as const }],
      '2026-03-02': [{ habitId: 'a', status: 'missed' as const }],
      '2026-03-03': [{ habitId: 'b', status: 'success' as const }],
      '2026-03-04': [{ habitId: 'a', status: 'success' as const }],
      '2026-04-01': [{ habitId: 'a', status: 'success' as const }],
    };
    expect(calculateHabitSuccessRate('a', entries, '2026-03-01', '2026-03-31')).toEqual({
      trackedDays: 3,
      successDays: 2,
      rate: 67,
    });
    expect(calculateHabitSuccessRate('c', entries, '2026-03-01', '2026-03-31')).toEqual({
      trackedDays: 0,
      successDays: 0,
      rate: 0,
    });
  });

  it('calculates day completion against a set of habits', () => {
    const entries = [
      { habitId: 'a', status: 'success' as const },
      { habitId: 'b', status: 'super_fail' as const },
      { habitId: 'x', status: 'success' as const },
    ];
    expect(calculateDayCompletion(entries, new Set(['a', 'b']))).toEqual({
      ratio: 0.5,
      successCount: 1,
      hasSuperFail: true,
    });
    expect(calculateDayCompletion(entries, new Set()).ratio).toBe(0);
    expect(calculateDayCompletion(entries.slice(0, 1), new Set(['a'])).ratio).toBe(1);
  });

  it('checks whether a habit is active on a date', () => {
    const created = '2026-03-10';
    const archived = Date.UTC(2026, 5, 1);
    expect(
      isHabitActiveOnDate({ trackingStartDate: created, archivedAt: null }, '2026-03-09'),
    ).toBe(false);
    expect(
      isHabitActiveOnDate({ trackingStartDate: created, archivedAt: null }, '2026-03-10'),
    ).toBe(true);
    expect(
      isHabitActiveOnDate({ trackingStartDate: created, archivedAt: archived }, '2026-06-01'),
    ).toBe(true);
    expect(
      isHabitActiveOnDate({ trackingStartDate: created, archivedAt: archived }, '2026-06-02'),
    ).toBe(false);
    // Habits created before tracking started count from MIN_TRACKING_DATE.
    expect(
      isHabitActiveOnDate({ trackingStartDate: '2025-01-01', archivedAt: null }, '2026-01-01'),
    ).toBe(true);
  });
});

describe('habit day state', () => {
  it('maps entries and missing days to heatmap states', async () => {
    const { getHabitDayState, getHabitDayLabel } = await import('@/lib/habit-day-state');
    const { formatUtcMsToDateKey } = await import('@shared/stats');
    const comment = {
      habitType: 'comment' as const,
      trackingStartDate: '2026-01-10',
      archivedAt: null,
    };
    const counter = { ...comment, habitType: 'large_counter' as const };
    const today = '2026-05-10';
    const state = (habit: typeof comment | typeof counter, entry: unknown, date: string) =>
      getHabitDayState(
        habit,
        entry as Parameters<typeof getHabitDayState>[1],
        date,
        today,
        formatUtcMsToDateKey,
      );
    const entry = (status: 'success' | 'missed' | 'super_fail', count: number | null = null) => ({
      habitId: 'h',
      status,
      count,
      note: null,
    });

    expect(state(comment, entry('success'), '2026-05-01').kind).toBe('success');
    expect(state(comment, entry('missed'), '2026-05-01').kind).toBe('missed');
    expect(state(comment, entry('super_fail'), '2026-05-01').kind).toBe('super_fail');
    expect(state(comment, undefined, '2026-05-01').kind).toBe('untracked');
    expect(state(comment, undefined, '2026-01-09').kind).toBe('inactive');
    // Entries before the tracking start don't count.
    expect(state(comment, entry('missed'), '2026-01-09').kind).toBe('inactive');
    expect(state(comment, undefined, '2025-12-31').kind).toBe('inactive');
    expect(state(comment, entry('success'), '2026-05-11').kind).toBe('future');
    expect(state(counter, entry('success', 0), '2026-05-01')).toEqual({
      kind: 'success',
      count: 0,
    });
    expect(state(counter, entry('missed', 250), '2026-05-01')).toEqual({
      kind: 'counter',
      count: 250,
    });

    const untracked = state(comment, undefined, '2026-05-01');
    expect(getHabitDayLabel(comment, undefined, untracked, '2026-05-01')).toBe(
      '01.05.2026 · Nicht erfasst',
    );
    expect(
      getHabitDayLabel(
        comment,
        entry('success'),
        state(comment, entry('success'), '2026-05-01'),
        '2026-05-01',
      ),
    ).toBe('01.05.2026 · Erledigt');
  });
});
