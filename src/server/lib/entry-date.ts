import {
  deleteEntryQuerySchema,
  MIN_TRACKING_DATE,
  upsertEntrySchema,
} from '@shared/schemas';
import { getUtcDateKey, shiftDateKey } from '@shared/stats';

export const ENTRY_DATE_OUT_OF_RANGE_MESSAGE =
  'Das Datum liegt außerhalb des erlaubten Zeitraums.';

/** Allowed: MIN_TRACKING_DATE ≤ date ≤ UTC today + 1 (covers clients ahead of UTC). */
export function isEntryDateInRange(dateKey: string, now: Date = new Date()): boolean {
  const maxDate = shiftDateKey(getUtcDateKey(now), 1);
  return dateKey >= MIN_TRACKING_DATE && dateKey <= maxDate;
}

const dateInRange = (data: { date: string }) => isEntryDateInRange(data.date);
const outOfRange = { message: ENTRY_DATE_OUT_OF_RANGE_MESSAGE, path: ['date'] };

export const serverUpsertEntrySchema = upsertEntrySchema.refine(dateInRange, outOfRange);

export const serverDeleteEntryQuerySchema = deleteEntryQuerySchema.refine(dateInRange, outOfRange);
