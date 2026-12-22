import { ArchiveRestore, Trash2 } from 'lucide-react';
import type { HabitDto } from '@shared/schemas';
import { HabitBadgeIcon } from '@/components/common/HabitBadgeIcon';
import { Button } from '@/components/ui/button';

type Props = {
  habit: HabitDto;
  restoreDisabled: boolean;
  deleteDisabled: boolean;
  onRestore: () => void;
  onDelete: () => void;
};

export function ArchivedHabitItem({
  habit,
  restoreDisabled,
  deleteDisabled,
  onRestore,
  onDelete,
}: Props) {
  return (
    <div
      className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      data-testid="archived-habit-item"
    >
      <div className="flex min-w-0 items-center gap-3">
        <HabitBadgeIcon habit={habit} className="h-9 w-9 rounded-lg" iconClassName="h-4 w-4" />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{habit.name}</p>
          {habit.description ? (
            <p className="truncate text-xs text-muted-foreground">{habit.description}</p>
          ) : null}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Button size="sm" variant="outline" disabled={restoreDisabled} onClick={onRestore}>
          <ArchiveRestore className="h-4 w-4" />
          Wiederherstellen
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="text-destructive hover:text-destructive"
          disabled={deleteDisabled}
          onClick={onDelete}
          aria-label={`${habit.name} endgültig löschen`}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
