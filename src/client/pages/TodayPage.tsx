import { lazy, Suspense, useMemo, useState } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { CalendarCheck2, Plus } from 'lucide-react';
import { MIN_TRACKING_DATE, type HabitDto } from '@shared/schemas';
import { clampTrackingDate } from '@shared/stats';
import { DayFeed } from '@/components/today/DayFeed';
import { DayFeedSkeleton } from '@/components/today/DayFeedSkeleton';
import { HabitLegend } from '@/components/today/HabitLegend';
import { TodayHeader } from '@/components/today/TodayHeader';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { useDaysFeed, useUpdateHabit } from '@/lib/queries';
import { useTodayKey } from '@/lib/use-today-key';

const HabitFormDialog = lazy(() =>
  import('@/components/habit-form/HabitFormDialog').then((mod) => ({
    default: mod.HabitFormDialog,
  })),
);

const FEED_PAGE_SIZE = 14;

export function TodayPage() {
  const todayKey = useTodayKey();
  const search = useSearch({ from: '/' });
  const navigate = useNavigate();

  const startDate = clampTrackingDate(search.date ?? todayKey, todayKey, MIN_TRACKING_DATE);

  const feedQuery = useDaysFeed(startDate, FEED_PAGE_SIZE);
  const archiveHabit = useUpdateHabit();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<HabitDto | null>(null);

  const pages = feedQuery.data?.pages;
  const habits = useMemo(() => pages?.[0]?.habits ?? [], [pages]);
  const days = useMemo(() => pages?.flatMap((page) => page.days) ?? [], [pages]);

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

  function openHabitDialog(habit: HabitDto | null) {
    setEditingHabit(habit);
    setDialogOpen(true);
  }

  return (
    <div className="space-y-5" data-testid="today-page">
      <TodayHeader
        startDate={startDate}
        todayKey={todayKey}
        onJumpDate={handleJumpDate}
        onCreateHabit={() => openHabitDialog(null)}
      />

      {habits.length > 0 ? (
        <HabitLegend
          habits={habits}
          onEditHabit={openHabitDialog}
          onArchiveHabit={(id) => archiveHabit.mutate({ id, data: { archived: true } })}
        />
      ) : null}

      {feedQuery.isLoading ? (
        <DayFeedSkeleton />
      ) : feedQuery.isError ? (
        <EmptyState
          icon={CalendarCheck2}
          title="Habits konnten nicht geladen werden"
          description={feedQuery.error.message}
          action={
            <Button variant="outline" onClick={() => void feedQuery.refetch()}>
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
            <Button onClick={() => openHabitDialog(null)}>
              <Plus className="h-4 w-4" />
              Ersten Habit anlegen
            </Button>
          }
        />
      ) : (
        <DayFeed
          days={days}
          habits={habits}
          todayKey={todayKey}
          hasNextPage={feedQuery.hasNextPage}
          isFetchingNextPage={feedQuery.isFetchingNextPage}
          fetchNextPage={feedQuery.fetchNextPage}
        />
      )}

      {dialogOpen ? (
        <Suspense fallback={null}>
          <HabitFormDialog open={dialogOpen} onOpenChange={setDialogOpen} habit={editingHabit} />
        </Suspense>
      ) : null}
    </div>
  );
}
