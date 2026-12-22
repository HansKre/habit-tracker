import type { HabitDto } from '@shared/schemas';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { HabitFormBody } from './HabitFormBody';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  habit?: HabitDto | null;
};

export function HabitFormDialog({ open, onOpenChange, habit }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[90vh] overflow-y-auto sm:max-w-md"
        data-testid="habit-form-dialog"
      >
        {open ? (
          <HabitFormBody
            key={habit?.id ?? 'new'}
            habit={habit}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
