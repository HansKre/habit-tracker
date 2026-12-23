import { useState } from 'react';
import { useNavigate, useParams, useSearch } from '@tanstack/react-router';
import { BarChart3 } from 'lucide-react';
import { MIN_TRACKING_YEAR } from '@shared/schemas';
import { BackToHistoryLink } from '@/components/habit-stats/BackToHistoryLink';
import { HabitDetailContent } from '@/components/habit-stats/HabitDetailContent';
import { HabitDetailHeader } from '@/components/habit-stats/HabitDetailHeader';
import { HabitNotFound } from '@/components/habit-stats/HabitNotFound';
import { DayDetailDialog } from '@/components/history/DayDetailDialog';
import { HistorySkeleton } from '@/components/history/HistorySkeleton';
import { useHistoryData } from '@/components/history/use-history-data';
import { YearSelector } from '@/components/history/YearSelector';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { useHistoryYear } from '@/lib/use-history-year';

export function HabitDetailPage() {
  const { habitId } = useParams({ from: '/history/$habitId' });
  const search = useSearch({ from: '/history/$habitId' });
  const navigate = useNavigate({ from: '/history/$habitId' });
  const { todayKey, currentYear, selectedYear, referenceDate } = useHistoryYear(search.year);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const { query, habits, streakEntriesByDate, habitById, maxCountByHabitId } = useHistoryData(
    selectedYear,
    todayKey,
  );
  const habit = habitById.get(habitId);
  const selectedDayEntries = selectedDay ? (streakEntriesByDate[selectedDay] ?? []) : [];

  function handleEditDay(date: string) {
    void navigate({ to: '/', search: date === todayKey ? {} : { date } });
  }

  const yearSelector = (
    <YearSelector
      year={selectedYear}
      minYear={MIN_TRACKING_YEAR}
      maxYear={currentYear}
      onChange={(year) => void navigate({ search: { year }, replace: true })}
    />
  );

  return (
    <div className="space-y-6" data-testid="habit-detail-page">
      {query.isLoading ? (
        <HistorySkeleton />
      ) : query.isError ? (
        <EmptyState
          icon={BarChart3}
          title="Statistik nicht verfügbar"
          description="Die Daten zu diesem Habit konnten gerade nicht geladen werden."
          action={
            <Button variant="outline" onClick={() => void query.refetch()}>
              Erneut versuchen
            </Button>
          }
        />
      ) : habit ? (
        <>
          <HabitDetailHeader habit={habit} year={selectedYear} actions={yearSelector} />
          <HabitDetailContent
            habit={habit}
            year={selectedYear}
            entriesByDate={streakEntriesByDate}
            todayKey={todayKey}
            referenceDate={referenceDate}
            maxCount={maxCountByHabitId.get(habit.id) ?? 1}
            onSelectDay={setSelectedDay}
          />
        </>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            <BackToHistoryLink year={selectedYear} />
            {yearSelector}
          </div>
          <HabitNotFound year={selectedYear} />
        </>
      )}

      <DayDetailDialog
        date={selectedDay}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedDay(null);
          }
        }}
        habits={habits}
        entries={selectedDayEntries}
        onEditDay={handleEditDay}
      />
    </div>
  );
}
