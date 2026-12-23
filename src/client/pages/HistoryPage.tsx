import { useState } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { BarChart3 } from 'lucide-react';
import { MIN_TRACKING_YEAR } from '@shared/schemas';
import { HabitOverview } from '@/components/habit-stats/HabitOverview';
import { useHabitStats } from '@/components/habit-stats/use-habit-stats';
import { DayDetailDialog } from '@/components/history/DayDetailDialog';
import { HistoryHeader } from '@/components/history/HistoryHeader';
import { HistorySkeleton } from '@/components/history/HistorySkeleton';
import { HistoryTabs } from '@/components/history/HistoryTabs';
import { useHistoryData } from '@/components/history/use-history-data';
import { YearCalendarGrid } from '@/components/history/YearCalendarGrid';
import { YearSelector } from '@/components/history/YearSelector';
import { YearStatCards } from '@/components/history/YearStatCards';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { TooltipProvider } from '@/components/ui/tooltip';
import type { HistoryTab } from '@/lib/history-search';
import { useHistoryYear } from '@/lib/use-history-year';

export function HistoryPage() {
  const navigate = useNavigate({ from: '/history' });
  const search = useSearch({ from: '/history' });
  const { todayKey, currentYear, selectedYear, referenceDate } = useHistoryYear(search.year);
  const tab = search.tab ?? 'habits';
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const {
    query,
    habits,
    entriesByDate,
    streakEntriesByDate,
    habitById,
    maxCountByHabitId,
    yearStats,
  } = useHistoryData(selectedYear, todayKey);
  const statsByHabitId = useHabitStats(habits, streakEntriesByDate, selectedYear, referenceDate);

  const selectedDayEntries = selectedDay ? (entriesByDate[selectedDay] ?? []) : [];

  function updateSearch(next: { year?: number; tab?: HistoryTab }) {
    void navigate({ search: (prev) => ({ ...prev, ...next }), replace: true });
  }

  function handleEditDay(date: string) {
    void navigate({ to: '/', search: date === todayKey ? {} : { date } });
  }

  return (
    <TooltipProvider delayDuration={120}>
      <div className="space-y-6" data-testid="history-page">
        <HistoryHeader
          actions={
            <YearSelector
              year={selectedYear}
              minYear={MIN_TRACKING_YEAR}
              maxYear={currentYear}
              onChange={(year) => updateSearch({ year })}
            />
          }
        />

        {query.isLoading ? (
          <HistorySkeleton />
        ) : query.isError ? (
          <EmptyState
            icon={BarChart3}
            title="Statistiken nicht verfügbar"
            description="Deine Statistik konnte gerade nicht geladen werden."
            action={
              <Button variant="outline" onClick={() => void query.refetch()}>
                Erneut versuchen
              </Button>
            }
          />
        ) : (
          <>
            <YearStatCards stats={yearStats} habitById={habitById} onSelectDay={setSelectedDay} />
            <HistoryTabs
              value={tab}
              onChange={(nextTab) => updateSearch({ tab: nextTab })}
              habitsContent={
                <HabitOverview
                  habits={habits}
                  statsByHabitId={statsByHabitId}
                  maxCountByHabitId={maxCountByHabitId}
                  year={selectedYear}
                  entriesByDate={streakEntriesByDate}
                  todayKey={todayKey}
                  referenceDate={referenceDate}
                />
              }
              daysContent={
                <YearCalendarGrid
                  year={selectedYear}
                  todayKey={todayKey}
                  habits={habits}
                  habitById={habitById}
                  maxCountByHabitId={maxCountByHabitId}
                  entriesByDate={entriesByDate}
                  onSelectDay={setSelectedDay}
                />
              }
            />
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
    </TooltipProvider>
  );
}
