import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  createHabitSchema,
  HABIT_COLORS,
  HABIT_ICONS,
  HABIT_TYPES,
  type HabitColor,
  type HabitDto,
  type HabitIcon,
  type HabitType,
  type UpdateHabitInput,
} from '@shared/schemas';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  HABIT_COLOR_META,
  HABIT_ICON_META,
  HABIT_TYPE_META,
  HabitIconGlyph,
} from '@/lib/habit-meta';
import {
  describeTypeConversion,
  getAffectedEntries,
  isTypeChangeConversionError,
} from '@/lib/habit-type-change';
import { useCreateHabit, useUpdateHabit } from '@/lib/queries';
import { cn } from '@/lib/utils';

interface HabitFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  habit?: HabitDto | null;
}

function HabitFormBody({
  habit,
  onClose,
}: {
  habit?: HabitDto | null;
  onClose: () => void;
}) {
  const isEdit = Boolean(habit);
  const createHabit = useCreateHabit();
  const updateHabit = useUpdateHabit();

  const [name, setName] = useState(habit?.name ?? '');
  const [description, setDescription] = useState(habit?.description ?? '');
  const [habitType, setHabitType] = useState<HabitType | null>(habit?.habitType ?? null);
  const [icon, setIcon] = useState<HabitIcon>(habit?.icon ?? 'check-circle');
  const [color, setColor] = useState<HabitColor>(habit?.color ?? 'emerald');
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    description?: string;
    habitType?: string;
  }>({});

  const [pendingConversion, setPendingConversion] = useState<{
    data: UpdateHabitInput;
    from: HabitType;
    to: HabitType;
    affectedEntries: number;
  } | null>(null);

  const isSubmitting = createHabit.isPending || updateHabit.isPending;

  async function confirmConversion() {
    if (!habit || !pendingConversion) {
      return;
    }
    try {
      await updateHabit.mutateAsync({
        id: habit.id,
        data: { ...pendingConversion.data, convertEntries: true },
      });
      setPendingConversion(null);
      onClose();
    } catch {
      setPendingConversion(null);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    if (!habitType) {
      setFieldErrors((prev) => ({
        ...prev,
        habitType: 'Bitte wähle eine Habit-Art aus.',
      }));
      return;
    }

    const parsed = createHabitSchema.safeParse({
      name,
      description: description.trim() ? description : null,
      icon,
      color,
      habitType,
    });

    if (!parsed.success) {
      const nextErrors: { name?: string; description?: string; habitType?: string } = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === 'name' && !nextErrors.name) {
          nextErrors.name = issue.message;
        } else if (key === 'description' && !nextErrors.description) {
          nextErrors.description = issue.message;
        } else if (key === 'habitType' && !nextErrors.habitType) {
          nextErrors.habitType = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});

    try {
      if (isEdit && habit) {
        await updateHabit.mutateAsync({
          id: habit.id,
          data: parsed.data,
        });
      } else {
        await createHabit.mutateAsync(parsed.data);
      }

      onClose();
    } catch (err) {
      if (habit && isTypeChangeConversionError(err)) {
        setPendingConversion({
          data: parsed.data,
          from: habit.habitType,
          to: parsed.data.habitType,
          affectedEntries: getAffectedEntries(err),
        });
      }
      // Other errors: toast via the mutation's onError
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="space-y-4"
    >
      <DialogHeader>
        <DialogTitle>{isEdit ? 'Habit bearbeiten' : 'Neuen Habit anlegen'}</DialogTitle>
        <DialogDescription>
          {isEdit
            ? 'Passe Name, Beschreibung, Art, Icon oder Farbe deines Habits an.'
            : 'Definiere eine klare tägliche Gewohnheit und wähle die passende Erfassungsart.'}
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="space-y-2">
          <Label>Art des Habits</Label>
          <div className="grid gap-2" role="radiogroup" aria-label="Art des Habits">
            {HABIT_TYPES.map((typeKey) => {
              const meta = HABIT_TYPE_META[typeKey];
              const TypeIcon = meta.icon;
              const selected = habitType === typeKey;
              return (
                <button
                  key={typeKey}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    setHabitType(typeKey);
                    setFieldErrors((prev) => ({ ...prev, habitType: undefined }));
                  }}
                  className={cn(
                    'flex items-start gap-3 rounded-xl border p-2.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    selected
                      ? 'border-primary bg-primary/[0.08] ring-2 ring-primary/20'
                      : 'border-border bg-background hover:bg-accent/60',
                  )}
                >
                  <span
                    className={cn(
                      'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                      selected
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground',
                    )}
                  >
                    <TypeIcon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium leading-tight">{meta.label}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {meta.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          {fieldErrors.habitType ? (
            <p className="text-xs font-medium text-destructive">{fieldErrors.habitType}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="habit-name">Name</Label>
          <Input
            id="habit-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="z. B. 20 Minuten lesen"
            maxLength={80}
            autoFocus
            aria-invalid={Boolean(fieldErrors.name)}
          />
          {fieldErrors.name ? (
            <p className="text-xs font-medium text-destructive">{fieldErrors.name}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="habit-description">Beschreibung (optional)</Label>
          <Textarea
            id="habit-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="z. B. Mindestens 10 Seiten vor dem Schlafengehen"
            maxLength={240}
            rows={2}
            aria-invalid={Boolean(fieldErrors.description)}
          />
          {fieldErrors.description ? (
            <p className="text-xs font-medium text-destructive">{fieldErrors.description}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label>Icon</Label>
          <div className="grid grid-cols-6 gap-2">
            {HABIT_ICONS.map((iconKey) => {
              const meta = HABIT_ICON_META[iconKey];
              const selected = icon === iconKey;
              const colorMeta = HABIT_COLOR_META[color];
              return (
                <button
                  key={iconKey}
                  type="button"
                  onClick={() => setIcon(iconKey)}
                  title={meta.label}
                  aria-label={`Icon ${meta.label}`}
                  aria-pressed={selected}
                  className={cn(
                    'flex h-10 items-center justify-center rounded-xl border transition-all',
                    selected
                      ? cn('border-primary ring-2 ring-primary/25', colorMeta.iconBg, colorMeta.iconText)
                      : 'border-border bg-background text-muted-foreground hover:bg-accent hover:text-foreground',
                  )}
                >
                  <HabitIconGlyph icon={iconKey} className="h-4 w-4" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <Label>Farbe</Label>
          <div className="flex flex-wrap gap-2.5">
            {HABIT_COLORS.map((colorKey) => {
              const meta = HABIT_COLOR_META[colorKey];
              const selected = color === colorKey;
              return (
                <button
                  key={colorKey}
                  type="button"
                  onClick={() => setColor(colorKey)}
                  title={meta.label}
                  aria-label={`Farbe ${meta.label}`}
                  aria-pressed={selected}
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-full border transition-transform',
                    selected
                      ? 'scale-110 border-foreground ring-2 ring-foreground/20'
                      : 'border-transparent hover:scale-105',
                  )}
                >
                  <span className={cn('h-6 w-6 rounded-full', meta.swatch)} />
                </button>
              );
            })}
          </div>
        </div>

        <DialogFooter className="pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Abbrechen
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Speichert…' : isEdit ? 'Änderungen speichern' : 'Habit erstellen'}
          </Button>
        </DialogFooter>
      </form>

      <ConfirmDialog
        open={pendingConversion !== null}
        onOpenChange={(next) => {
          if (!next) {
            setPendingConversion(null);
          }
        }}
        title="Habit-Art ändern?"
        description={
          pendingConversion ? (
            <div className="space-y-2">
              <p>
                {pendingConversion.affectedEntries} bestehende Einträge werden umgewandelt:
              </p>
              <ul className="list-disc space-y-1 pl-5">
                {describeTypeConversion(pendingConversion.from, pendingConversion.to).map(
                  (line) => (
                    <li key={line}>{line}</li>
                  ),
                )}
              </ul>
              <p>Das kann nicht rückgängig gemacht werden.</p>
            </div>
          ) : null
        }
        confirmLabel="Umwandeln und speichern"
        destructive
        pending={updateHabit.isPending}
        onConfirm={() => void confirmConversion()}
      />
    </motion.div>
  );
}

export function HabitFormDialog({ open, onOpenChange, habit }: HabitFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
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
