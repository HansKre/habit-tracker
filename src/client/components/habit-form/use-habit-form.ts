import { useState, type FormEvent } from 'react';
import { formatLocalDateKey } from '@shared/stats';
import {
  createHabitSchema,
  type CreateHabitInput,
  type HabitColor,
  type HabitDto,
  type HabitIcon,
  type HabitType,
} from '@shared/schemas';
import { getAffectedEntries, isTypeChangeConversionError } from '@/lib/habit-type-change';
import { useCreateHabit, useUpdateHabit } from '@/lib/queries';
import type { PendingConversion } from './TypeConversionDialog';

export type FieldErrors = {
  name?: string;
  description?: string;
  habitType?: string;
  trackingStartDate?: string;
};

const FIELD_KEYS = ['name', 'description', 'habitType', 'trackingStartDate'] as const;
type FieldKey = (typeof FIELD_KEYS)[number];

function isFieldKey(value: unknown): value is FieldKey {
  return FIELD_KEYS.some((key) => key === value);
}

/** Form state, validation and submit (incl. the confirm-then-convert flow for type changes). */
export function useHabitForm(habit: HabitDto | null | undefined, onDone: () => void) {
  const createHabit = useCreateHabit();
  const updateHabit = useUpdateHabit();

  const [name, setName] = useState(habit?.name ?? '');
  const [description, setDescription] = useState(habit?.description ?? '');
  const [habitType, setHabitTypeState] = useState<HabitType | null>(habit?.habitType ?? null);
  const [icon, setIcon] = useState<HabitIcon>(habit?.icon ?? 'check-circle');
  const [color, setColor] = useState<HabitColor>(habit?.color ?? 'emerald');
  const [trackingStartDate, setTrackingStartDate] = useState(
    habit?.trackingStartDate ?? formatLocalDateKey(),
  );
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [pendingConversion, setPendingConversion] = useState<
    (PendingConversion & { data: CreateHabitInput }) | null
  >(null);

  function setHabitType(next: HabitType) {
    setHabitTypeState(next);
    setFieldErrors((prev) => ({ ...prev, habitType: undefined }));
  }

  async function confirmConversion() {
    if (!habit || !pendingConversion) {
      return;
    }
    try {
      await updateHabit.mutateAsync({
        id: habit.id,
        data: { ...pendingConversion.data, convertEntries: true },
      });
      onDone();
    } catch {
      // Toast via the mutation's onError.
    } finally {
      setPendingConversion(null);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!habitType) {
      setFieldErrors((prev) => ({ ...prev, habitType: 'Bitte wähle eine Habit-Art aus.' }));
      return;
    }

    const parsed = createHabitSchema.safeParse({
      name,
      description: description.trim() ? description : null,
      icon,
      color,
      habitType,
      trackingStartDate,
    });
    if (trackingStartDate > formatLocalDateKey()) {
      setFieldErrors({ trackingStartDate: 'Der Tracking-Start darf nicht in der Zukunft liegen.' });
      return;
    }
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (isFieldKey(key) && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }
    setFieldErrors({});

    try {
      if (habit) {
        await updateHabit.mutateAsync({ id: habit.id, data: parsed.data });
      } else {
        await createHabit.mutateAsync(parsed.data);
      }
      onDone();
    } catch (err) {
      if (habit && isTypeChangeConversionError(err)) {
        setPendingConversion({
          data: parsed.data,
          from: habit.habitType,
          to: parsed.data.habitType,
          affectedEntries: getAffectedEntries(err),
        });
      }
      // Other errors: toast via the mutation's onError.
    }
  }

  return {
    values: { name, description, habitType, icon, color, trackingStartDate },
    setters: { setName, setDescription, setHabitType, setIcon, setColor, setTrackingStartDate },
    fieldErrors,
    isSubmitting: createHabit.isPending || updateHabit.isPending,
    isConverting: updateHabit.isPending,
    pendingConversion,
    cancelConversion: () => setPendingConversion(null),
    confirmConversion,
    handleSubmit,
  };
}
