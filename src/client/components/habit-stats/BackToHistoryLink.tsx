import { Link } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';

type Props = {
  year: number;
};

export function BackToHistoryLink({ year }: Props) {
  return (
    <Link
      to="/history"
      search={(prev) => ({ ...prev, year, tab: 'habits' })}
      className="inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      data-testid="back-to-history-link"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      Statistik
    </Link>
  );
}
