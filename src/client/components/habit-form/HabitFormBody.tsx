import { motion } from 'framer-motion';
import type { HabitDto } from '@shared/schemas';
import { Button } from '@/components/ui/button';
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ColorPicker } from './ColorPicker';
import { HabitTypeRadioGroup } from './HabitTypeRadioGroup';
import { IconPicker } from './IconPicker';
import { TextField } from './TextField';
import { TrackingStartField } from './TrackingStartField';
import { TypeConversionDialog } from './TypeConversionDialog';
import { useHabitForm } from './use-habit-form';

type Props = {
  habit?: HabitDto | null;
  onClose: () => void;
};

export function HabitFormBody({ habit, onClose }: Props) {
  const isEdit = Boolean(habit);
  const form = useHabitForm(habit, onClose);
  const { values, setters, fieldErrors } = form;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="space-y-4"
      data-testid="habit-form-body"
    >
      <DialogHeader>
        <DialogTitle>{isEdit ? 'Habit bearbeiten' : 'Neuen Habit anlegen'}</DialogTitle>
        <DialogDescription>
          {isEdit
            ? 'Passe Name, Beschreibung, Art, Statistik-Start, Icon oder Farbe deines Habits an.'
            : 'Definiere eine klare tägliche Gewohnheit und wähle die passende Erfassungsart.'}
        </DialogDescription>
      </DialogHeader>

      <form
        onSubmit={(e) => void form.handleSubmit(e)}
        className="space-y-4"
        noValidate
        data-testid="habit-form"
      >
        <HabitTypeRadioGroup
          value={values.habitType}
          error={fieldErrors.habitType}
          onChange={setters.setHabitType}
        />
        <TextField
          id="habit-name"
          label="Name"
          value={values.name}
          onChange={setters.setName}
          placeholder="z. B. 20 Minuten lesen"
          maxLength={80}
          error={fieldErrors.name}
          autoFocus
        />
        <TextField
          id="habit-description"
          label="Beschreibung (optional)"
          value={values.description}
          onChange={setters.setDescription}
          placeholder="z. B. Mindestens 10 Seiten vor dem Schlafengehen"
          maxLength={240}
          error={fieldErrors.description}
          multiline
        />
        <TrackingStartField
          value={values.trackingStartDate}
          onChange={setters.setTrackingStartDate}
          error={fieldErrors.trackingStartDate}
        />
        <IconPicker value={values.icon} color={values.color} onChange={setters.setIcon} />
        <ColorPicker value={values.color} onChange={setters.setColor} />

        <DialogFooter className="pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Abbrechen
          </Button>
          <Button type="submit" disabled={form.isSubmitting}>
            {form.isSubmitting ? 'Speichert…' : isEdit ? 'Änderungen speichern' : 'Habit erstellen'}
          </Button>
        </DialogFooter>
      </form>

      <TypeConversionDialog
        conversion={form.pendingConversion}
        pending={form.isConverting}
        onCancel={form.cancelConversion}
        onConfirm={() => void form.confirmConversion()}
      />
    </motion.div>
  );
}
