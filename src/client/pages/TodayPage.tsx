import { lazy, Suspense, useState } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { AnimatePresence } from 'framer-motion';
import { AlertCircle, CalendarCheck2, Plus } from 'lucide-react';
import { MIN_TRACKING_DATE, type EntryStatus, type HabitDto } from '@shared/schemas';
import { clampTrackingDate, formatLocalDateKey } from '@shared/stats';
import { DayNavigator } from '@/components/DayNavigator';
import { HabitTodayCard } from '@/components/HabitTodayCard';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import {
  useDeleteHabit,
  useDeleteHabitEntry,
  useTodayHabits,
  useTrackedDates,
  useUpsertHabitEntry,
} from '@/lib/queries';

const HabitFormDialog = lazy(() =>
  import('@/components/HabitFormDialog').then((mod) => ({ default: mod.HabitFormDialog })),
);

function formatGermanDateHeading(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1);
  return new Intl.DateTimeFormat('de-DE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function TodayPage() {
  const todayKey = formatLocalDateKey();
  const search = useSearch({ from: '/' });
  const navigate = useNavigate();

  const selectedDate = clampTrackingDate(search.date ?? todayKey, todayKey, MIN_TRACKING_DATE);

  const { data, isLoading, isError, error, refetch } = useTodayHabits(selectedDate);
  const trackedQuery = useTrackedDates(
    MIN_TRACKING_DATE > todayKey ? todayKey : MIN_TRACKING_DATE,
    todayKey,
  );
  const upsertEntry = useUpsertHabitEntry(selectedDate);
  const deleteEntry = useDeleteHabitEntry(selectedDate);
  const archiveHabit = useDeleteHabit();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<HabitDto | null>(null);

  const habits = data?.habits ?? [];
  const countsByDate = trackedQuery.data?.countsByDate ?? {};
  const isUntrackedDay =
    habits.length > 0 && !isLoading && !isError && habits.every((h) => !h.todayEntry);

  function handleSelectDate(nextDate: string) {
    const clamped = clampTrackingDate(nextDate, todayKey, MIN_TRACKING_DATE);
    void navigate({
      to: '/',
      search: clamped === todayKey ? {} : { date: clamped },
      replace: true,
    });
  }

  function openCreateDialog() {
    setEditingHabit(null);
    setDialogOpen(true);
  }

  function openEditDialog(habit: HabitDto) {
    setEditingHabit(habit);
    setDialogOpen(true);
  }

  function handleSetStatus(habitId: string, status: EntryStatus, note?: string | null) {
    upsertEntry.mutate({
      habitId,
      status,
      ...(note !== undefined ? { note } : {}),
      feedback: 'status',
    });
  }

  function handleSaveNote(habitId: string, status: EntryStatus, note: string | null) {
    upsertEntry.mutate({
      habitId,
      status,
      note,
      feedback: 'note',
    });
  }

  function handleResetEntry(habitId: string) {
    deleteEntry.mutate({ habitId });
  }

  function handleArchive(habitId: string) {
    archiveHabit.mutate({ id: habitId, permanent: false });
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium capitalize text-primary">
            {formatGermanDateHeading(selectedDate)}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            {selectedDate === todayKey ? 'Deine Habits heute' : 'Habits erfassen'}
          </h1>
        </div>

        <Button onClick={openCreateDialog} className="w-full sm:w-auto">
          <Plus className="h-4 w-4" />
          Neuer Habit
        </Button>
      </section>

      <DayNavigator
        selectedDate={selectedDate}
        todayKey={todayKey}
        minDate={MIN_TRACKING_DATE}
        countsByDate={countsByDate}
        onSelectDate={handleSelectDate}
      />

      {isUntrackedDay ? (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-dashed border-amber-500/70 bg-amber-500/[0.08] px-4 py-3 text-sm text-amber-800 dark:text-amber-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Für diesen Tag wurden noch keine Habits erfasst.</span>
        </div>
      ) : null}

      {isLoading ? (
        <div className="space-y-3" aria-label="Lade Habits">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-24 animate-pulse rounded-xl border bg-card/60" />
          ))}
        </div>
      ) : isError ? (
        <EmptyState
          icon={CalendarCheck2}
          title="Habits konnten nicht geladen werden"
          description={
            error instanceof Error
              ? error.message
              : 'Beim Laden deiner Tagesübersicht ist ein Fehler aufgetreten.'
          }
          action={
            <Button variant="outline" onClick={() => refetch()}>
              Erneut versuchen
            </Button>
          }
        />
      ) : habits.length === 0 ? (
        <EmptyState
          icon={CalendarCheck2}
          title="Noch keine Habits angelegt"
          description="Starte klein: Lege deinen ersten täglichen Habit an und baue Schritt für Schritt eine stabile Routine auf."
          action={
            <Button onClick={openCreateDialog}>
              <Plus className="h-4 w-4" />
              Ersten Habit anlegen
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          <AnimatePresence initial={false}>
            {habits.map((habit, index) => (
              <HabitTodayCard
                key={`${habit.id}-${selectedDate}`}
                habit={habit}
                selectedDate={selectedDate}
                index={index}
                onSetStatus={handleSetStatus}
                onSaveNote={handleSaveNote}
                onResetEntry={handleResetEntry}
                onEdit={openEditDialog}
                onArchive={handleArchive}
                isSaving={upsertEntry.isPending || deleteEntry.isPending}
              />
            ))}
          </AnimatePresence>
        </div>
      )}

      {dialogOpen ? (
        <Suspense fallback={null}>
          <HabitFormDialog open={dialogOpen} onOpenChange={setDialogOpen} habit={editingHabit} />
        </Suspense>
      ) : null}
    </div>
  );
}
