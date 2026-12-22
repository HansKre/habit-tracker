import { Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';

type Props = {
  showReset: boolean;
  onReset: () => void;
};

export function WinningStreaksHeader({ showReset, onReset }: Props) {
  return (
    <div
      className="flex flex-wrap items-start justify-between gap-3"
      data-testid="winning-streaks-header"
    >
      <div>
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-amber-500" aria-hidden="true" />
          <h2 className="text-base font-semibold tracking-tight">Winning Streaks</h2>
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Klicke auf einen Habit für visuelle &amp; tabellarische Erfolgsserien.
        </p>
      </div>
      {showReset ? (
        <Button type="button" variant="outline" size="sm" onClick={onReset} className="h-8 text-xs">
          Übersicht (Alle)
        </Button>
      ) : null}
    </div>
  );
}
