import { Fragment } from 'react';
import type { HabitDto } from '@shared/schemas';
import { Separator } from '@/components/ui/separator';
import { ArchivedHabitItem } from './ArchivedHabitItem';

type Props = {
  isLoading: boolean;
  habits: HabitDto[];
  restoreDisabled: boolean;
  deleteDisabled: boolean;
  onRestore: (habit: HabitDto) => void;
  onDelete: (habit: HabitDto) => void;
};

export function ArchivedHabitsList({
  isLoading,
  habits,
  restoreDisabled,
  deleteDisabled,
  onRestore,
  onDelete,
}: Props) {
  if (isLoading) {
    return <div className="h-16 animate-pulse rounded-xl bg-muted/60" />;
  }
  if (habits.length === 0) {
    return <p className="text-sm text-muted-foreground">Aktuell sind keine Habits archiviert.</p>;
  }
  return (
    <div className="space-y-3" data-testid="archived-habits-list">
      {habits.map((habit, idx) => (
        <Fragment key={habit.id}>
          {idx > 0 ? <Separator /> : null}
          <ArchivedHabitItem
            habit={habit}
            restoreDisabled={restoreDisabled}
            deleteDisabled={deleteDisabled}
            onRestore={() => onRestore(habit)}
            onDelete={() => onDelete(habit)}
          />
        </Fragment>
      ))}
    </div>
  );
}
