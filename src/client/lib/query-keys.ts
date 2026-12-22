export const HABITS_KEY = ['habits'] as const;
export const DAYS_FEED_KEY = ['habits', 'days'] as const;
export const CALENDAR_KEY = ['habits', 'calendar'] as const;
export const HABITS_LIST_KEY = ['habits', 'list'] as const;

export const queryKeys = {
  all: HABITS_KEY,
  me: ['auth', 'me'] as const,
  daysFeed: (startDate: string, limit = 14) => [...DAYS_FEED_KEY, startDate, limit] as const,
  habits: (archived: boolean) => [...HABITS_LIST_KEY, { archived }] as const,
  calendar: (year: number) => [...CALENDAR_KEY, year] as const,
};

export function getQueryKeyForApiUrl(rawUrl: string): readonly unknown[] | null {
  let url: URL;
  try {
    url = new URL(rawUrl, 'http://localhost');
  } catch {
    return null;
  }

  switch (url.pathname) {
    case '/api/auth/me':
      return queryKeys.me;
    case '/api/habits/days':
      return DAYS_FEED_KEY;
    case '/api/habits/calendar': {
      const yearParam = url.searchParams.get('year');
      if (yearParam !== null && yearParam.trim() !== '') {
        const year = Number(yearParam);
        if (Number.isInteger(year)) {
          return queryKeys.calendar(year);
        }
      }
      return CALENDAR_KEY;
    }
    case '/api/habits': {
      const archivedParam = url.searchParams.get('archived');
      if (archivedParam === 'true') {
        return queryKeys.habits(true);
      }
      if (archivedParam === 'false') {
        return queryKeys.habits(false);
      }
      return HABITS_LIST_KEY;
    }
    default:
      return null;
  }
}
