import type { CalendarEntryDto, HabitDto } from '@shared/schemas';

export type CalendarLookup = {
  habitById: ReadonlyMap<string, HabitDto>;
  maxCountByHabitId: ReadonlyMap<string, number>;
};

export type CalendarEntries = Record<string, CalendarEntryDto[]>;
