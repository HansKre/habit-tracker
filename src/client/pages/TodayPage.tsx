import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import {
  Archive,
  CalendarCheck2,
  Check,
  Loader2,
  MoreHorizontal,
  OctagonAlert,
  Pencil,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import { MIN_TRACKING_DATE, type EntryStatus, type HabitDto } from '@shared/schemas';
import { clampTrackingDate, shiftDateKey } from '@shared/stats';
import { DayRow } from '@/components/DayRow';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/ui/empty-state';
import { HABIT_COLOR_META, HABIT_TYPE_META, HabitIconGlyph } from '@/lib/habit-meta';
import {
  useDaysFeed,
  useUpdateHabit,
  useDeleteHabitEntry,
  useUpsertHabitEntry,
} from '@/lib/queries';
import { useTodayKey } from '@/lib/use-today-key';
import { cn } from '@/lib/utils';

const HabitFormDialog = lazy(() =>
  import('@/components/HabitFormDialog').then((mod) => ({ default: mod.HabitFormDialog })),
);

export function TodayPage() {
  const todayKey = useTodayKey();
  const yesterdayKey = shiftDateKey(todayKey, -1);
  const search = useSearch({ from: '/' });
  const navigate = useNavigate();

  const startDate = clampTrackingDate(search.date ?? todayKey, todayKey, MIN_TRACKING_DATE);

  const feedQuery = useDaysFeed(startDate, 14);
  const upsertEntry = useUpsertHabitEntry();
  const deleteEntry = useDeleteHabitEntry();
  const archiveHabit = useUpdateHabit();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<HabitDto | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const { hasNextPage, isFetchingNextPage, fetchNextPage } = feedQuery;

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasNextPage) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          void fetchNextPage();
        }
      },
      { rootMargin: '400px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const pages = feedQuery.data?.pages;
  const habits = useMemo(() => pages?.[0]?.habits ?? [], [pages]);
  const days = useMemo(() => pages?.flatMap((page) => page.days) ?? [], [pages]);

  const hasCommentHabit = useMemo(
    () => habits.some((h) => h.habitType === 'comment'),
    [habits],
  );
  const hasSmallCounterHabit = useMemo(
    () => habits.some((h) => h.habitType === 'small_counter'),
    [habits],
  );
  const hasLargeCounterHabit = useMemo(
    () => habits.some((h) => h.habitType === 'large_counter'),
    [habits],
  );

  function handleJumpDate(nextDate: string) {
    if (!nextDate) {
      return;
    }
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

  function handleSetStatus(
    habitId: string,
    date: string,
    status: EntryStatus,
    note?: string | null,
  ) {
    upsertEntry.mutate({
      habitId,
      date,
      status,
      ...(note !== undefined ? { note } : {}),
      feedback: 'status',
    });
  }

  function handleSaveNote(habitId: string, date: string, status: EntryStatus, note: string | null) {
    upsertEntry.mutate({
      habitId,
      date,
      status,
      note,
      feedback: 'note',
    });
  }

  function handleResetEntry(habitId: string, date: string) {
    deleteEntry.mutate({ habitId, date });
  }

  function handleSetCounter(habitId: string, date: string, count: number, note?: string | null) {
    upsertEntry.mutate({
      habitId,
      date,
      status: count === 0 ? 'success' : 'missed',
      count,
      ...(note !== undefined ? { note } : {}),
      feedback: 'counter',
    });
  }

  function handleSaveCounterNote(
    habitId: string,
    date: string,
    count: number,
    note: string | null,
  ) {
    upsertEntry.mutate({
      habitId,
      date,
      status: count === 0 ? 'success' : 'missed',
      count,
      note,
      feedback: 'note',
    });
  }

  function handleArchive(habitId: string) {
    archiveHabit.mutate({ id: habitId, data: { archived: true } });
  }

  return (
    <div className="space-y-5">
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">Tageweise Erfassung ab 01.01.2026</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Deine Habits</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            aria-label="Zu Datum springen"
            min={MIN_TRACKING_DATE}
            max={todayKey}
            value={startDate}
            onChange={(e) => handleJumpDate(e.target.value)}
            className="h-9 rounded-lg border border-input bg-background px-2.5 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
          />

          {startDate < todayKey ? (
            <Button type="button" variant="outline" size="sm" onClick={() => handleJumpDate(todayKey)}>
              <RotateCcw className="h-3.5 w-3.5" />
              Zurück zu heute
            </Button>
          ) : null}

          <Button onClick={openCreateDialog} className="w-full sm:w-auto">
            <Plus className="h-4 w-4" />
            Neuer Habit
          </Button>
        </div>
      </section>

      {habits.length > 0 ? (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {habits.map((habit) => {
              const colorMeta = HABIT_COLOR_META[habit.color];
              return (
                <div
                  key={habit.id}
                  className="inline-flex items-center gap-1.5 rounded-full border bg-card py-1 pl-2.5 pr-1 text-xs font-medium"
                >
                  <span className={cn('h-2 w-2 rounded-full', colorMeta.swatch)} />
                  <HabitIconGlyph
                    icon={habit.icon}
                    className={cn('h-3.5 w-3.5', colorMeta.iconText)}
                  />
                  <span>{habit.name}</span>
                  {habit.habitType !== 'comment' ? (
                    <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                      {HABIT_TYPE_META[habit.habitType].shortLabel}
                    </span>
                  ) : null}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        aria-label={`Optionen für ${habit.name}`}
                        className="inline-flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                      >
                        <MoreHorizontal className="h-3.5 w-3.5" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => openEditDialog(habit)}>
                        <Pencil className="h-4 w-4" />
                        Bearbeiten
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => handleArchive(habit.id)}
                        className="text-destructive focus:text-destructive"
                      >
                        <Archive className="h-4 w-4" />
                        Archivieren
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
            {hasCommentHabit ? (
              <>
                <span className="inline-flex items-center gap-1">
                  <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" /> Ja
                </span>
                <span className="inline-flex items-center gap-1">
                  <X className="h-3 w-3 text-rose-500" aria-hidden="true" /> Nein
                </span>
                <span className="inline-flex items-center gap-1">
                  <OctagonAlert className="h-3 w-3 text-red-700 dark:text-red-400" aria-hidden="true" />{' '}
                  Super-Fail
                </span>
              </>
            ) : null}
            {hasSmallCounterHabit ? (
              <span className="inline-flex items-center gap-1">
                <X className="h-3 w-3 text-rose-500" aria-hidden="true" /> +1 Zähler ·{' '}
                <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" /> −1 (0 = automatisch Erfolg)
              </span>
            ) : null}
            {hasLargeCounterHabit ? (
              <span className="inline-flex items-center gap-1">
                Zahlenfeld: 0 = automatisch Erfolg · &gt; 0 = Fail
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 rounded-sm border border-dashed border-amber-500/80 bg-amber-500/15"
                aria-hidden="true"
              />
              Nicht erfasst
            </span>
          </div>
        </div>
      ) : null}

      {feedQuery.isLoading ? (
        <div className="space-y-3" aria-label="Lade Tagesliste">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-28 animate-pulse rounded-xl border bg-card/60" />
          ))}
        </div>
      ) : feedQuery.isError ? (
        <EmptyState
          icon={CalendarCheck2}
          title="Habits konnten nicht geladen werden"
          description={
            feedQuery.error instanceof Error
              ? feedQuery.error.message
              : 'Beim Laden deiner Tagesübersicht ist ein Fehler aufgetreten.'
          }
          action={
            <Button variant="outline" onClick={() => feedQuery.refetch()}>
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
          {days.map((day) => (
            <DayRow
              key={day.date}
              day={day}
              habits={habits}
              todayKey={todayKey}
              yesterdayKey={yesterdayKey}
              onSetStatus={handleSetStatus}
              onSaveNote={handleSaveNote}
              onSetCounter={handleSetCounter}
              onSaveCounterNote={handleSaveCounterNote}
              onResetEntry={handleResetEntry}
            />
          ))}

          <div ref={sentinelRef} className="flex justify-center py-4">
            {isFetchingNextPage ? (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Lade ältere Tage…
              </div>
            ) : hasNextPage ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void fetchNextPage()}
              >
                Ältere Tage laden
              </Button>
            ) : (
              <p className="text-xs text-muted-foreground">Anfang erreicht · 01.01.2026</p>
            )}
          </div>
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
