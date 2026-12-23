import { MIN_TRACKING_YEAR } from '@shared/schemas';
import { resolveSelectedYear } from './history-search';
import { useTodayKey } from './use-today-key';

/** Today, the current year, the selected year and the last day that counts for statistics. */
export function useHistoryYear(searchYear: number | undefined) {
  const todayKey = useTodayKey();
  const currentYear = Math.max(MIN_TRACKING_YEAR, Number(todayKey.slice(0, 4)));
  const selectedYear = resolveSelectedYear(searchYear, currentYear);
  const referenceDate = selectedYear === currentYear ? todayKey : `${selectedYear}-12-31`;
  return { todayKey, currentYear, selectedYear, referenceDate };
}
