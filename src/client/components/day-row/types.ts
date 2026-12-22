import type { DayFeedItemDto, EntryStatus } from '@shared/schemas';

export type FeedEntry = DayFeedItemDto['entries'][string];

export type DayEntryHandlers = {
  onSetStatus: (habitId: string, date: string, status: EntryStatus, note?: string | null) => void;
  onSaveNote: (habitId: string, date: string, status: EntryStatus, note: string | null) => void;
  onSetCounter: (habitId: string, date: string, count: number, note?: string | null) => void;
  onSaveCounterNote: (habitId: string, date: string, count: number, note: string | null) => void;
  onResetEntry: (habitId: string, date: string) => void;
};
