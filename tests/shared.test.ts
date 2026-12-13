import { describe, expect, it } from 'vitest';
import {
  createHabitSchema,
  isValidDateKey,
  updateHabitSchema,
  upsertEntrySchema,
  type EntryStatus,
} from '@shared/schemas';
import {
  buildDateRange,
  buildDescendingDatePage,
  buildMonthDateKeys,
  calculateCurrentStreak,
  calculateHabitCounterSummary,
  calculateHabitStats,
  calculateHabitWinningStreaks,
  calculateLongestStreak,
  calculateYearDayStats,
  clampTrackingDate,
  expandImplicitCounterEntries,
  getDaysInMonth,
  getEffectiveCount,
  getMonthWeekdayOffsetMondayFirst,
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

  it('preserves yesterday streak when today is open and resets when today is missed', () => {
    const map = new Map<string, EntryStatus>([
      ['2026-11-20', 'success'],
      ['2026-11-21', 'success'],
      ['2026-11-22', 'success'],
    ]);

    expect(calculateCurrentStreak(map, '2026-11-23')).toBe(3);

    map.set('2026-11-23', 'success');
    expect(calculateCurrentStreak(map, '2026-11-23')).toBe(4);

    map.set('2026-11-23', 'missed');
    expect(calculateCurrentStreak(map, '2026-11-23')).toBe(0);

    map.set('2026-11-23', 'super_fail');
    expect(calculateCurrentStreak(map, '2026-11-23')).toBe(0);
  });

  it('computes longest streak ignoring gaps and duplicate dates', () => {
    const entries = [
      { date: '2026-11-01', status: 'success' as const },
      { date: '2026-11-02', status: 'success' as const },
      { date: '2026-11-04', status: 'success' as const },
      { date: '2026-11-05', status: 'success' as const },
      { date: '2026-11-06', status: 'success' as const },
      { date: '2026-11-07', status: 'missed' as const },
    ];
    expect(calculateLongestStreak(entries)).toBe(3);
  });

  it('builds 30-day window and calculates success rate from habit creation date', () => {
    const createdAtMs = Date.UTC(2026, 10, 14, 10, 0, 0); // 2026-11-14 -> 10 tracked days up to 2026-11-23
    const entries = [
      { date: '2026-11-14', status: 'success' as const, note: null },
      { date: '2026-11-15', status: 'success' as const, note: null },
      { date: '2026-11-16', status: 'missed' as const, note: null },
      { date: '2026-11-22', status: 'success' as const, note: null },
      { date: '2026-11-23', status: 'success' as const, note: null },
    ];

    const result = calculateHabitStats(entries, '2026-11-23', createdAtMs, 30);
    expect(result.days).toHaveLength(30);
    expect(result.days[29]?.date).toBe('2026-11-23');
    expect(result.days[29]?.status).toBe('success');
    expect(result.stats.currentStreak).toBe(2);
    expect(result.stats.longestStreak).toBe(2);
    expect(result.stats.completedDays30).toBe(4);
    expect(result.stats.missedDays30).toBe(1);
    expect(result.stats.trackedWindowDays).toBe(10);
    expect(result.stats.successRate30Days).toBe(40);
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

    const page2 = buildDescendingDatePage(page1.nextCursor!, 3, '2026-01-01');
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

  it('treats both small_counter and large_counter habits as implicitly fulfilled (0 = success) from MIN_TRACKING_DATE regardless of createdAt', () => {
    const createdAt = Date.UTC(2026, 4, 2, 9, 0, 0); // 2026-05-02
    const archivedAt = Date.UTC(2026, 4, 5, 18, 0, 0); // 2026-05-05

    const activeLarge = {
      id: 'lc-1',
      habitType: 'large_counter' as const,
      createdAt,
      archivedAt: null,
    };
    const archivedLarge = {
      id: 'lc-2',
      habitType: 'large_counter' as const,
      createdAt,
      archivedAt,
    };
    const smallHabit = {
      id: 'sc-1',
      habitType: 'small_counter' as const,
      createdAt,
      archivedAt: null,
    };
    const commentHabit = {
      id: 'ch-1',
      habitType: 'comment' as const,
      createdAt,
      archivedAt: null,
    };

    expect(isImplicitCounterSuccessDate(commentHabit, '2026-05-03', '2026-05-06')).toBe(false);
    expect(isImplicitCounterSuccessDate(smallHabit, '2025-12-31', '2026-05-06')).toBe(false);
    expect(isImplicitCounterSuccessDate(smallHabit, '2026-01-01', '2026-05-06')).toBe(true);
    expect(isImplicitCounterSuccessDate(smallHabit, '2026-05-01', '2026-05-06')).toBe(true);
    expect(isImplicitCounterSuccessDate(smallHabit, '2026-05-03', '2026-05-06')).toBe(true);
    expect(isImplicitCounterSuccessDate(activeLarge, '2025-12-31', '2026-05-06')).toBe(false);
    expect(isImplicitCounterSuccessDate(activeLarge, '2026-01-01', '2026-05-06')).toBe(true);
    expect(isImplicitCounterSuccessDate(activeLarge, '2026-05-01', '2026-05-06')).toBe(true);
    expect(isImplicitCounterSuccessDate(activeLarge, '2026-05-02', '2026-05-06')).toBe(true);
    expect(isImplicitCounterSuccessDate(activeLarge, '2026-05-06', '2026-05-06')).toBe(true);
    expect(isImplicitCounterSuccessDate(activeLarge, '2026-05-07', '2026-05-06')).toBe(false);
    expect(isImplicitCounterSuccessDate(archivedLarge, '2026-05-05', '2026-05-06')).toBe(true);
    expect(isImplicitCounterSuccessDate(archivedLarge, '2026-05-06', '2026-05-06')).toBe(false);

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

    expect(expandedMay['2026-05-01']).toEqual([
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
    expect(streaks.longestStreak).toBe(3);
    expect(streaks.currentStreak).toBe(2);
    expect(streaks.totalSuccessDays).toBe(5);

    const smallStreaks = calculateHabitWinningStreaks('sc-1', expandedMay, '2026-05-06');
    expect(smallStreaks.longestStreak).toBe(3);
    expect(smallStreaks.currentStreak).toBe(2);
    expect(smallStreaks.totalSuccessDays).toBe(5);

    const summary = calculateHabitCounterSummary('lc-1', 2026, expandedMay, '2026-05-06');
    expect(summary.trackedDays).toBe(6);
    expect(summary.zeroDays).toBe(5);
    expect(summary.failDays).toBe(1);
    expect(summary.totalCount).toBe(250);

    const yearStats = calculateYearDayStats(2026, '2026-05-06', expandedMay, new Set(['lc-1', 'sc-1']));
    expect(yearStats.allCompletedDays).toBe(5);

    const largeHabitStats = calculateHabitStats(
      [{ date: '2026-05-04', status: 'missed', count: 250, note: null }],
      '2026-05-06',
      createdAt,
      30,
      { habitType: 'large_counter', archivedAt: null },
    );
    expect(largeHabitStats.stats.currentStreak).toBe(2);
    expect(largeHabitStats.stats.longestStreak).toBe(123);
    expect(largeHabitStats.stats.completedDays30).toBe(29);
    expect(largeHabitStats.stats.missedDays30).toBe(1);
    expect(largeHabitStats.stats.trackedWindowDays).toBe(30);
    expect(largeHabitStats.stats.successRate30Days).toBe(97);

    const smallHabitStats = calculateHabitStats(
      [{ date: '2026-05-04', status: 'missed', count: 2, note: 'Schokolade' }],
      '2026-05-06',
      createdAt,
      30,
      { habitType: 'small_counter', archivedAt: null },
    );
    expect(smallHabitStats.stats.currentStreak).toBe(2);
    expect(smallHabitStats.stats.longestStreak).toBe(123);
    expect(smallHabitStats.stats.completedDays30).toBe(29);
    expect(smallHabitStats.stats.missedDays30).toBe(1);
    expect(smallHabitStats.stats.trackedWindowDays).toBe(30);
    expect(smallHabitStats.stats.successRate30Days).toBe(97);

    const janBoundedStats = calculateHabitStats(
      [{ date: '2026-01-04', status: 'missed', count: 100, note: null }],
      '2026-01-05',
      createdAt,
      30,
      { habitType: 'large_counter', archivedAt: null },
    );
    expect(janBoundedStats.stats.completedDays30).toBe(4);
    expect(janBoundedStats.stats.missedDays30).toBe(1);
    expect(janBoundedStats.stats.trackedWindowDays).toBe(5);
    expect(janBoundedStats.stats.successRate30Days).toBe(80);
    expect(janBoundedStats.stats.longestStreak).toBe(3);
    expect(janBoundedStats.stats.currentStreak).toBe(1);
  });
});
