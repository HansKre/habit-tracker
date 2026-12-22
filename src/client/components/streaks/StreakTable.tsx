import type { WinningStreakDto } from '@shared/stats';
import { StreakTableRow } from './StreakTableRow';

type Props = {
  streaks: WinningStreakDto[];
  onSelectDay: (dateKey: string) => void;
};

export function StreakTable({ streaks, onSelectDay }: Props) {
  return (
    <div className="rounded-xl border bg-muted/20 p-3" data-testid="streak-table">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Tabellarische Ansicht
      </p>
      <div className="max-h-64 overflow-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b text-muted-foreground">
              <th className="py-1.5 pr-2 font-medium">#</th>
              <th className="px-2 py-1.5 font-medium">Zeitraum</th>
              <th className="px-2 py-1.5 text-right font-medium">Dauer</th>
              <th className="py-1.5 pl-2 text-right font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {streaks.map((streak, idx) => (
              <StreakTableRow
                key={`${streak.startDate}-${streak.endDate}`}
                index={idx}
                streak={streak}
                onSelect={() => onSelectDay(streak.endDate)}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
