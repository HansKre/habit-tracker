import { useMemo } from 'react';
import type { DayEntryHandlers } from '@/components/day-row/types';
import { useDeleteHabitEntry, useUpsertHabitEntry } from '@/lib/queries';

const counterStatus = (count: number) => (count === 0 ? 'success' : 'missed');

/** Wires day-row callbacks to the entry mutations. */
export function useDayEntryHandlers(): DayEntryHandlers {
  const { mutate: upsert } = useUpsertHabitEntry();
  const { mutate: remove } = useDeleteHabitEntry();

  return useMemo(
    () => ({
      onSetStatus: (habitId, date, status, note) =>
        upsert({
          habitId,
          date,
          status,
          ...(note !== undefined ? { note } : {}),
          feedback: 'status',
        }),
      onSaveNote: (habitId, date, status, note) =>
        upsert({ habitId, date, status, note, feedback: 'note' }),
      onSetCounter: (habitId, date, count, note) =>
        upsert({
          habitId,
          date,
          status: counterStatus(count),
          count,
          ...(note !== undefined ? { note } : {}),
          feedback: 'counter',
        }),
      onSaveCounterNote: (habitId, date, count, note) =>
        upsert({ habitId, date, status: counterStatus(count), count, note, feedback: 'note' }),
      onResetEntry: (habitId, date) => remove({ habitId, date }),
    }),
    [upsert, remove],
  );
}
