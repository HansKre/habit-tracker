import { MIN_TRACKING_YEAR } from '@shared/schemas';

export const HISTORY_TABS = ['habits', 'days'] as const;
export type HistoryTab = (typeof HISTORY_TABS)[number];

export type YearSearch = { year?: number };
export type HistorySearch = YearSearch & { tab?: HistoryTab };

const MAX_YEAR = 2100;

function parseYear(value: unknown): number | undefined {
  const year = typeof value === 'string' ? Number(value) : value;
  return typeof year === 'number' &&
    Number.isInteger(year) &&
    year >= MIN_TRACKING_YEAR &&
    year <= MAX_YEAR
    ? year
    : undefined;
}

function isHistoryTab(value: unknown): value is HistoryTab {
  return HISTORY_TABS.some((tab) => tab === value);
}

export function validateYearSearch(search: Record<string, unknown>): YearSearch {
  const year = parseYear(search.year);
  return year !== undefined ? { year } : {};
}

export function validateHistorySearch(search: Record<string, unknown>): HistorySearch {
  return {
    ...validateYearSearch(search),
    ...(isHistoryTab(search.tab) ? { tab: search.tab } : {}),
  };
}

/** Year from the URL, clamped to [MIN_TRACKING_YEAR, currentYear]. */
export function resolveSelectedYear(searchYear: number | undefined, currentYear: number): number {
  return Math.min(currentYear, Math.max(MIN_TRACKING_YEAR, searchYear ?? currentYear));
}
