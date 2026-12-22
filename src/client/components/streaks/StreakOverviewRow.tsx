import { Flame } from 'lucide-react';
import type { HabitDto } from '@shared/schemas';
import type { HabitCounterSummaryDto, HabitWinningStreaksDto } from '@shared/stats';
import { HabitBadgeIcon } from '@/components/common/HabitBadgeIcon';
import { pluralizeDays } from '@/lib/date-format';
import { formatGermanNumber, HABIT_COLOR_META, HABIT_TYPE_META } from '@/lib/habit-meta';
import { cn } from '@/lib/utils';

type Props = {
  habit: HabitDto;
  summary: HabitWinningStreaksDto | undefined;
  counterSummary: HabitCounterSummaryDto | undefined;
  showCounterColumn: boolean;
  maxLongestOverall: number;
  onSelect: () => void;
};

/** Row is clickable; the inner button makes it keyboard-accessible (its click bubbles up). */
export function StreakOverviewRow({
  habit,
  summary,
  counterSummary,
  showCounterColumn,
  maxLongestOverall,
  onSelect,
}: Props) {
  const colorMeta = HABIT_COLOR_META[habit.color];
  const longest = summary?.longestStreak ?? 0;
  const current = summary?.currentStreak ?? 0;
  const widthPct = longest > 0 ? Math.max(8, Math.round((longest / maxLongestOverall) * 100)) : 0;

  return (
    <tr
      onClick={onSelect}
      className="cursor-pointer transition-colors hover:bg-muted/50"
      data-testid="streak-overview-row"
    >
      <td className="py-2.5 pr-3">
        <button
          type="button"
          className="flex items-center gap-2 rounded text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={`${habit.name}: Serien anzeigen`}
        >
          <HabitBadgeIcon habit={habit} />
          <span className="font-medium">{habit.name}</span>
          {habit.habitType !== 'comment' ? (
            <span className="hidden rounded-full bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground sm:inline">
              {HABIT_TYPE_META[habit.habitType].shortLabel}
            </span>
          ) : null}
        </button>
      </td>
      <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
        {current > 0 ? (
          <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
            <Flame className="h-3 w-3" aria-hidden="true" />
            {pluralizeDays(current)}
          </span>
        ) : (
          <span className="text-muted-foreground">0 Tage</span>
        )}
      </td>
      <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
        {pluralizeDays(longest)}
      </td>
      <td className="px-3 py-2.5 text-right text-muted-foreground tabular-nums">
        {summary?.totalSuccessDays ?? 0}
      </td>
      {showCounterColumn ? (
        <td className="px-3 py-2.5 text-right text-muted-foreground tabular-nums">
          {counterSummary
            ? `Σ ${formatGermanNumber(counterSummary.totalCount)} · Max ${formatGermanNumber(counterSummary.maxCount)}`
            : '—'}
        </td>
      ) : null}
      <td className="hidden py-2.5 pl-3 sm:table-cell">
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
          {widthPct > 0 ? (
            <div
              className={cn('h-full rounded-full', colorMeta.swatch)}
              style={{ width: `${widthPct}%` }}
            />
          ) : null}
        </div>
      </td>
    </tr>
  );
}
