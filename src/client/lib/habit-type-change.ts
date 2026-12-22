import { HABIT_TYPE_CHANGE_REQUIRES_CONVERSION, type HabitType } from '@shared/schemas';
import { isCounterHabitType } from '@shared/stats';
import { ApiError, getApiErrorCode } from './api';

export function isTypeChangeConversionError(err: unknown): err is ApiError {
  return getApiErrorCode(err) === HABIT_TYPE_CHANGE_REQUIRES_CONVERSION;
}

export function getAffectedEntries(err: ApiError): number {
  const data: unknown = err.data;
  if (typeof data === 'object' && data !== null && 'affectedEntries' in data) {
    const value = data.affectedEntries;
    return typeof value === 'number' ? value : 0;
  }
  return 0;
}

/** German description of what converting existing entries does to the data. */
export function describeTypeConversion(from: HabitType, to: HabitType): string[] {
  if (!isCounterHabitType(from) && isCounterHabitType(to)) {
    return [
      'Erfolg wird zu Zählerwert 0, Fail zu Zählerwert 1.',
      'Super-Fail wird zu Fail (Zählerwert 1).',
    ];
  }
  if (isCounterHabitType(from) && !isCounterHabitType(to)) {
    return ['Zählerwerte gehen verloren; Erfolg und Fail bleiben erhalten.'];
  }
  return [];
}
