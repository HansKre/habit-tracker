import type { HabitType } from '@shared/schemas';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { describeTypeConversion } from '@/lib/habit-type-change';

export type PendingConversion = {
  from: HabitType;
  to: HabitType;
  affectedEntries: number;
};

type Props = {
  conversion: PendingConversion | null;
  pending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function TypeConversionDialog({ conversion, pending, onCancel, onConfirm }: Props) {
  return (
    <ConfirmDialog
      open={conversion !== null}
      onOpenChange={(open) => {
        if (!open) {
          onCancel();
        }
      }}
      title="Habit-Art ändern?"
      description={
        conversion ? (
          <div className="space-y-2" data-testid="type-conversion-details">
            <p>{conversion.affectedEntries} bestehende Einträge werden umgewandelt:</p>
            <ul className="list-disc space-y-1 pl-5">
              {describeTypeConversion(conversion.from, conversion.to).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <p>Das kann nicht rückgängig gemacht werden.</p>
          </div>
        ) : null
      }
      confirmLabel="Umwandeln und speichern"
      destructive
      pending={pending}
      onConfirm={onConfirm}
    />
  );
}
