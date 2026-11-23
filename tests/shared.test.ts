import { describe, expect, it } from 'vitest';
import {
  createHabitSchema,
  isValidDateKey,
  updateHabitSchema,
  upsertEntrySchema,
  type EntryStatus,
} from '@shared/schemas';
import {
  calculateCurrentStreak,
  calculateHabitStats,
  calculateLongestStreak,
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
        status: 'invalid',
      }).success,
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
