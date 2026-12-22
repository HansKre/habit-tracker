import { CalendarCheck2 } from 'lucide-react';

export function NoHabitsForDay() {
  return (
    <div
      className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed py-8 text-center text-sm text-muted-foreground"
      data-testid="day-detail-empty"
    >
      <CalendarCheck2 className="h-6 w-6 text-muted-foreground/70" />
      <p>Für diesen Tag sind noch keine Habits vorhanden.</p>
    </div>
  );
}
