import { useState } from 'react';
import { Archive, ChevronDown } from 'lucide-react';
import type { HabitDto } from '@shared/schemas';
import { cn } from '@/lib/utils';
import { HabitCardGrid, type HabitCardGridProps } from './HabitCardGrid';

type Props = HabitCardGridProps & {
  habits: HabitDto[];
};

export function ArchivedHabitsSection({ habits, ...gridProps }: Props) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <section className="space-y-3" data-testid="archived-habits-section">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        className="inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Archive className="h-4 w-4" aria-hidden="true" />
        Archiviert ({habits.length})
        <ChevronDown
          className={cn('h-4 w-4 transition-transform', isOpen && 'rotate-180')}
          aria-hidden="true"
        />
      </button>
      {isOpen ? <HabitCardGrid habits={habits} {...gridProps} /> : null}
    </section>
  );
}
