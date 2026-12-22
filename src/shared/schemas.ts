import { z } from 'zod';

export const HABIT_ICONS = [
  'check-circle',
  'flame',
  'book-open',
  'dumbbell',
  'droplets',
  'moon',
  'sun',
  'heart',
  'brain',
  'leaf',
  'music',
  'code',
] as const;

export type HabitIcon = (typeof HABIT_ICONS)[number];

export const HABIT_COLORS = [
  'emerald',
  'sky',
  'violet',
  'amber',
  'rose',
  'indigo',
  'teal',
  'orange',
] as const;

export type HabitColor = (typeof HABIT_COLORS)[number];

export const MIN_TRACKING_YEAR = 2026;
export const MIN_TRACKING_DATE = `${MIN_TRACKING_YEAR}-01-01`;

export const ENTRY_STATUSES = ['success', 'missed', 'super_fail'] as const;
export type EntryStatus = (typeof ENTRY_STATUSES)[number];

export const HABIT_TYPES = ['comment', 'small_counter', 'large_counter'] as const;
export type HabitType = (typeof HABIT_TYPES)[number];

const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function isValidDateKey(value: string): boolean {
  if (!DATE_KEY_REGEX.test(value)) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return false;
  }
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

export const dateStringSchema = z
  .string()
  .refine(isValidDateKey, 'Bitte ein gültiges Datum im Format JJJJ-MM-TT angeben.');

export const habitIconSchema = z.enum(HABIT_ICONS);
export const habitColorSchema = z.enum(HABIT_COLORS);
export const habitTypeSchema = z.enum(HABIT_TYPES);
export const entryStatusSchema = z.enum(ENTRY_STATUSES);

export const createHabitSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Bitte gib einen Namen für den Habit ein.')
    .max(80, 'Der Name darf maximal 80 Zeichen lang sein.'),
  description: z
    .string()
    .trim()
    .max(240, 'Die Beschreibung darf maximal 240 Zeichen lang sein.')
    .nullish()
    .transform((v) => (v && v.length > 0 ? v : null)),
  icon: habitIconSchema.default('check-circle'),
  color: habitColorSchema.default('emerald'),
  habitType: habitTypeSchema.default('comment'),
});

export type CreateHabitInput = z.input<typeof createHabitSchema>;
export type CreateHabitParsed = z.infer<typeof createHabitSchema>;

export const updateHabitSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Bitte gib einen Namen für den Habit ein.')
      .max(80, 'Der Name darf maximal 80 Zeichen lang sein.')
      .optional(),
    description: z
      .string()
      .trim()
      .max(240, 'Die Beschreibung darf maximal 240 Zeichen lang sein.')
      .nullish()
      .transform((v) => (v === undefined ? undefined : v && v.length > 0 ? v : null)),
    icon: habitIconSchema.optional(),
    color: habitColorSchema.optional(),
    habitType: habitTypeSchema.optional(),
    archived: z.boolean().optional(),
    /** Required when changing habitType of a habit that already has entries. */
    convertEntries: z.boolean().optional(),
  })
  .refine(({ convertEntries: _convert, ...fields }) => Object.values(fields).some((value) => value !== undefined), {
    message: 'Mindestens ein Feld muss aktualisiert werden.',
  });

export type UpdateHabitInput = z.input<typeof updateHabitSchema>;

export const HABIT_TYPE_CHANGE_REQUIRES_CONVERSION = 'HABIT_TYPE_CHANGE_REQUIRES_CONVERSION';

export const upsertEntrySchema = z.object({
  date: dateStringSchema,
  status: entryStatusSchema,
  count: z
    .number()
    .int('Der Zähler muss eine ganze Zahl sein.')
    .min(0, 'Der Zähler darf nicht negativ sein.')
    .max(1_000_000, 'Der Zählerwert ist zu groß.')
    .nullish(),
  note: z
    .string()
    .trim()
    .max(300, 'Die Notiz darf maximal 300 Zeichen lang sein.')
    .nullish()
    .transform((v) => (v === undefined ? undefined : v && v.length > 0 ? v : null)),
});

export type UpsertEntryInput = z.input<typeof upsertEntrySchema>;

export const deleteEntryQuerySchema = z.object({
  date: dateStringSchema,
});

export const calendarQuerySchema = z.object({
  year: z.coerce.number().int().min(MIN_TRACKING_YEAR).max(2100).optional(),
});

export const daysFeedQuerySchema = z.object({
  cursor: dateStringSchema.optional(),
  limit: z.coerce.number().int().min(1).max(60).default(14),
  minDate: dateStringSchema.optional(),
});

export interface UserDto {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
}

export interface HabitDto {
  id: string;
  name: string;
  description: string | null;
  icon: HabitIcon;
  color: HabitColor;
  targetType: string;
  habitType: HabitType;
  archivedAt: number | null;
  createdAt: number;
  updatedAt: number;
}

export interface HabitEntryDto {
  id: string;
  habitId: string;
  date: string;
  status: EntryStatus;
  count: number | null;
  note: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface CalendarEntryDto {
  habitId: string;
  status: EntryStatus;
  count: number | null;
  note: string | null;
}

export interface YearCalendarResponseDto {
  year: number;
  habits: HabitDto[];
  entriesByDate: Record<string, CalendarEntryDto[]>;
}

export interface DayFeedItemDto {
  date: string;
  entries: Record<string, HabitEntryDto>;
}

export interface DaysFeedResponseDto {
  habits: HabitDto[];
  days: DayFeedItemDto[];
  nextCursor: string | null;
}
