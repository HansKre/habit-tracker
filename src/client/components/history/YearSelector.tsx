import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

type Props = {
  year: number;
  minYear: number;
  maxYear: number;
  onChange: (year: number) => void;
};

export function YearSelector({ year, minYear, maxYear, onChange }: Props) {
  return (
    <div className="flex items-center gap-2" data-testid="year-selector">
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label="Vorheriges Jahr"
        disabled={year <= minYear}
        onClick={() => onChange(Math.max(minYear, year - 1))}
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <span className="min-w-[4rem] text-center text-base font-bold tabular-nums">{year}</span>
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label="Nächstes Jahr"
        disabled={year >= maxYear}
        onClick={() => onChange(Math.min(maxYear, year + 1))}
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}
