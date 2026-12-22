import type { WinningStreakDto } from '@shared/stats';
import { formatDateRange, formatShortDate, pluralizeDays } from '@/lib/date-format';
import { StreakStatusBadges } from './StreakStatusBadges';

type Props = {
  index: number;
  streak: WinningStreakDto;
  onSelect: () => void;
};

/** Row is clickable; the period button makes it keyboard-accessible (its click bubbles up). */
export function StreakTableRow({ index, streak, onSelect }: Props) {
  const period = formatDateRange(streak.startDate, streak.endDate, formatShortDate);
  return (
    <tr
      onClick={onSelect}
      className="cursor-pointer transition-colors hover:bg-muted/60"
      data-testid="streak-table-row"
    >
      <td className="py-2 pr-2 text-muted-foreground tabular-nums">{index + 1}</td>
      <td className="px-2 py-2 tabular-nums">
        <button
          type="button"
          className="rounded text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={`Serie ${period} im Kalender anzeigen`}
        >
          {period}
        </button>
      </td>
      <td className="px-2 py-2 text-right font-semibold tabular-nums">
        {pluralizeDays(streak.length)}
      </td>
      <td className="py-2 pl-2 text-right">
        <StreakStatusBadges streak={streak} />
      </td>
    </tr>
  );
}
