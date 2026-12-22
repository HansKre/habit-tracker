import { Link } from '@tanstack/react-router';
import { CheckSquare } from 'lucide-react';

export function BrandLink() {
  return (
    <Link
      to="/"
      className="flex items-center gap-2.5 font-semibold tracking-tight"
      data-testid="brand-link"
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
        <CheckSquare className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="text-base sm:text-lg">Habit Tracker</span>
    </Link>
  );
}
