import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { BarChart3 } from 'lucide-react';
import { MIN_TRACKING_YEAR } from '@shared/schemas';
import { DayDetailDialog } from '@/components/history/DayDetailDialog';
import { HistoryHeader } from '@/components/history/HistoryHeader';
import { HistorySkeleton } from '@/components/history/HistorySkeleton';
import { useHistoryData } from '@/components/history/use-history-data';
import { YearCalendarGrid } from '@/components/history/YearCalendarGrid';
import { YearSelector } from '@/components/history/YearSelector';
import { YearStatCards } from '@/components/history/YearStatCards';
import { WinningStreaksPanel } from '@/components/streaks/WinningStreaksPanel';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useTodayKey } from '@/lib/use-today-key';

export function HistoryPage() {
  const navigate = useNavigate();
  const todayKey = useTodayKey();
  const currentYear = Math.max(MIN_TRACKING_YEAR, Number(todayKey.slice(0, 4)));

  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [highlightedHabitId, setHighlightedHabitId] = useState<string | null>(null);

  const {
    query,
    habits,
    entriesByDate,
    streakEntriesByDate,
    habitById,
    maxCountByHabitId,
    yearStats,
  } = useHistoryData(selectedYear, todayKey);

  const referenceDate = selectedYear === currentYear ? todayKey : `${selectedYear}-12-31`;
  const selectedDayEntries = selectedDay ? (entriesByDate[selectedDay] ?? []) : [];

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
              onChange={setSelectedYear}
            />
          }
        />

        {query.isLoading ? (
          <HistorySkeleton />
        ) : query.isError ? (
          <EmptyState
            icon={BarChart3}
            title="Statistiken nicht verfügbar"
            description="Dein Jahreskalender konnte gerade nicht geladen werden."
            action={
              <Button variant="outline" onClick={() => void query.refetch()}>
                Erneut versuchen
              </Button>
            }
          />
        ) : (
          <>
            <YearStatCards stats={yearStats} />
            <WinningStreaksPanel
              year={selectedYear}
              habits={habits}
              entriesByDate={streakEntriesByDate}
              referenceDate={referenceDate}
              selectedHabitId={highlightedHabitId}
              onSelectHabit={setHighlightedHabitId}
              onSelectDay={setSelectedDay}
            />
            <YearCalendarGrid
              year={selectedYear}
              todayKey={todayKey}
              habits={habits}
              habitById={habitById}
              maxCountByHabitId={maxCountByHabitId}
              entriesByDate={entriesByDate}
              highlightedHabitId={highlightedHabitId}
              onSelectDay={setSelectedDay}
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
