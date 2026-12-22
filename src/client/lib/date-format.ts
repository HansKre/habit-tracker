const LONG_DAY_FORMAT = new Intl.DateTimeFormat('de-DE', {
  weekday: 'long',
  day: '2-digit',
  month: 'long',
  year: 'numeric',
});
const SHORT_DATE_FORMAT = new Intl.DateTimeFormat('de-DE', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});
const COMPACT_DATE_FORMAT = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit' });

/** Local midnight Date for a YYYY-MM-DD key. */
export function toLocalDate(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

/** e.g. "Montag, 05. Januar 2026" */
export function formatDayLabel(dateKey: string): string {
  return LONG_DAY_FORMAT.format(toLocalDate(dateKey));
}

/** e.g. "05.01.2026" */
export function formatShortDate(dateKey: string): string {
  return SHORT_DATE_FORMAT.format(toLocalDate(dateKey));
}

/** e.g. "05.01." */
export function formatCompactDate(dateKey: string): string {
  return COMPACT_DATE_FORMAT.format(toLocalDate(dateKey));
}

export function pluralizeDays(count: number): string {
  return `${count} ${count === 1 ? 'Tag' : 'Tage'}`;
}

export const MONTH_NAMES = [
  'Januar',
  'Februar',
  'März',
  'April',
  'Mai',
  'Juni',
  'Juli',
  'August',
  'September',
  'Oktober',
  'November',
  'Dezember',
] as const;

export const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mär',
  'Apr',
  'Mai',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Okt',
  'Nov',
  'Dez',
] as const;

/** "05.01. – 07.01." or a single date when start === end. */
export function formatDateRange(
  startDate: string,
  endDate: string,
  format: (dateKey: string) => string,
): string {
  return startDate === endDate ? format(startDate) : `${format(startDate)} – ${format(endDate)}`;
}
