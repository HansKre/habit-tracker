import { SHORT_MONTH_NAMES } from '@/lib/date-format';

const isMonthStart = (date: string) => date.endsWith('-01');

/**
 * Month name for each week column that contains the 1st of a month.
 * The first column is labelled with its own month unless a new month starts in the next one.
 */
export function getColumnMonthLabels(columns: string[][], from: string): Array<string | null> {
  return columns.map((dates, idx) => {
    const visible = dates.filter((date) => date >= from);
    const monthStart = visible.find(isMonthStart);
    const nextHasMonthStart = columns[idx + 1]?.some(isMonthStart) ?? false;
    const labelDate = monthStart ?? (idx === 0 && !nextHasMonthStart ? visible[0] : undefined);
    if (!labelDate) {
      return null;
    }
    return SHORT_MONTH_NAMES[Number(labelDate.slice(5, 7)) - 1] ?? null;
  });
}
