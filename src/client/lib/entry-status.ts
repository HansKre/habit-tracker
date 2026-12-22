import type { EntryStatus, HabitType } from '@shared/schemas';
import { getEffectiveCount } from '@shared/stats';
import {
  formatGermanNumber,
  getLargeCounterTone,
  getSmallCounterTone,
  type CounterTone,
} from './habit-meta';

export type StatusEntry = { status: EntryStatus; count?: number | null };

/** Heat tone for counter habits; null for comment habits. */
export function getCounterTone(
  habitType: HabitType,
  count: number,
  maxCount: number,
): CounterTone | null {
  if (habitType === 'small_counter') {
    return getSmallCounterTone(count);
  }
  if (habitType === 'large_counter') {
    return getLargeCounterTone(count, maxCount);
  }
  return null;
}

export function getCommentStatusLabel(status: EntryStatus): string {
  if (status === 'success') {
    return 'Erledigt';
  }
  return status === 'super_fail' ? 'Super-Fail' : 'Nicht erfolgreich';
}

/** e.g. "Erledigt", "Super-Fail", "0 (Erfolg)", "3× Fail", "1.250 (Fail)" */
export function getEntryStatusLabel(habitType: HabitType, entry: StatusEntry): string {
  if (habitType === 'comment') {
    return getCommentStatusLabel(entry.status);
  }
  const count = getEffectiveCount(entry) ?? 0;
  if (count === 0) {
    return '0 (Erfolg)';
  }
  return habitType === 'small_counter' ? `${count}× Fail` : `${formatGermanNumber(count)} (Fail)`;
}
