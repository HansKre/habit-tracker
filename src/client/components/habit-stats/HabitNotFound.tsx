import { Link } from '@tanstack/react-router';
import { SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';

type Props = {
  year: number;
};

export function HabitNotFound({ year }: Props) {
  return (
    <EmptyState
      icon={SearchX}
      title="Habit nicht gefunden"
      description={`Für ${year} gibt es zu diesem Habit keine Daten.`}
      action={
        <Button asChild variant="outline">
          <Link to="/history" search={{ year }}>
            Zur Statistik
          </Link>
        </Button>
      }
    />
  );
}
