import { lazy, Suspense, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarCheck2, Plus, Sparkles } from 'lucide-react';
import type { EntryStatus, HabitDto } from '@shared/schemas';
import { formatLocalDateKey } from '@shared/stats';
import { HabitTodayCard } from '@/components/HabitTodayCard';

const HabitFormDialog = lazy(() =>
  import('@/components/HabitFormDialog').then((mod) => ({ default: mod.HabitFormDialog })),
);
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { useDeleteHabit, useTodayHabits, useUpsertHabitEntry } from '@/lib/queries';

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
  const { data, isLoading, isError, error, refetch } = useTodayHabits(todayKey);
  const upsertEntry = useUpsertHabitEntry(todayKey);
  const archiveHabit = useDeleteHabit();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<HabitDto | null>(null);

  const habits = data?.habits ?? [];
  const completedCount = habits.filter((h) => h.todayEntry?.status === 'success').length;
  const totalCount = habits.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  function openCreateDialog() {
    setEditingHabit(null);
    setDialogOpen(true);
  }

  function openEditDialog(habit: HabitDto) {
    setEditingHabit(habit);
    setDialogOpen(true);
  }

  function handleSetStatus(habitId: string, status: EntryStatus) {
    upsertEntry.mutate({ habitId, status });
  }

  function handleArchive(habitId: string) {
    archiveHabit.mutate({ id: habitId, permanent: false });
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium capitalize text-primary">
            {formatGermanDateHeading(todayKey)}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Deine Habits heute</h1>
        </div>

        <Button onClick={openCreateDialog} className="w-full sm:w-auto">
          <Plus className="h-4 w-4" />
          Neuer Habit
        </Button>
      </section>

      {totalCount > 0 ? (
        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-muted-foreground">Tagesfortschritt</span>
            <span className="font-semibold">
              {completedCount} von {totalCount} erledigt ({progressPercent} %)
            </span>
          </div>
          <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-secondary">
            <motion.div
              className="h-full rounded-full bg-primary"
              initial={false}
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
            />
          </div>
          {completedCount === totalCount && totalCount > 0 ? (
            <motion.p
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Alle Habits für heute erledigt — stark drangeblieben!
            </motion.p>
          ) : null}
        </Card>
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
                key={habit.id}
                habit={habit}
                index={index}
                onSetStatus={handleSetStatus}
                onEdit={openEditDialog}
                onArchive={handleArchive}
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
