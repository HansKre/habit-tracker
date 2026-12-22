import { Pencil } from 'lucide-react';
import type { CalendarEntryDto, HabitDto } from '@shared/schemas';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatDayLabel } from '@/lib/date-format';
import { DayDetailHabitCard } from './DayDetailHabitCard';
import { NoHabitsForDay } from './NoHabitsForDay';

type Props = {
  date: string | null;
  onOpenChange: (open: boolean) => void;
  habits: HabitDto[];
  entries: CalendarEntryDto[];
  onEditDay: (date: string) => void;
};

export function DayDetailDialog({ date, onOpenChange, habits, entries, onEditDay }: Props) {
  const entryByHabitId = new Map(entries.map((entry) => [entry.habitId, entry]));
  const visibleHabits = habits.filter(
    (habit) => habit.archivedAt === null || entryByHabitId.has(habit.id),
  );

  return (
    <Dialog open={date !== null} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[85vh] max-w-lg overflow-y-auto"
        data-testid="day-detail-dialog"
      >
        {date ? (
          <>
            <DialogHeader>
              <div className="flex flex-wrap items-center gap-2 pr-6">
                <DialogTitle className="capitalize">{formatDayLabel(date)}</DialogTitle>
                {entries.length === 0 ? (
                  <Badge
                    variant="outline"
                    className="border-amber-500/60 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                  >
                    Keine Habits erfasst
                  </Badge>
                ) : null}
              </div>
              <DialogDescription>
                Tagesübersicht deiner erfassten Habits und Kommentare.
              </DialogDescription>
            </DialogHeader>

            {visibleHabits.length === 0 ? (
              <NoHabitsForDay />
            ) : (
              <div className="space-y-2.5" data-testid="day-detail-habits">
                {visibleHabits.map((habit) => (
                  <DayDetailHabitCard
                    key={habit.id}
                    habit={habit}
                    entry={entryByHabitId.get(habit.id)}
                  />
                ))}
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Schließen
              </Button>
              <Button
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  onEditDay(date);
                }}
              >
                <Pencil className="h-4 w-4" />
                Tag bearbeiten
              </Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
