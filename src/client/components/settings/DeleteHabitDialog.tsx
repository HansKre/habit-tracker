import type { HabitDto } from '@shared/schemas';
import { ConfirmDialog } from '@/components/ConfirmDialog';

type Props = {
  habit: HabitDto | null;
  pending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function DeleteHabitDialog({ habit, pending, onCancel, onConfirm }: Props) {
  return (
    <ConfirmDialog
      open={habit !== null}
      onOpenChange={(open) => {
        if (!open) {
          onCancel();
        }
      }}
      title="Habit endgültig löschen?"
      description={
        <p>
          „{habit?.name}“ und die gesamte Historie werden dauerhaft gelöscht. Das kann nicht
          rückgängig gemacht werden.
        </p>
      }
      confirmLabel="Endgültig löschen"
      destructive
      pending={pending}
      onConfirm={onConfirm}
    />
  );
}
