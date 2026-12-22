import { Plus, RotateCcw } from 'lucide-react';
import { MIN_TRACKING_DATE } from '@shared/schemas';
import { Button } from '@/components/ui/button';
import { formatShortDate } from '@/lib/date-format';
import { DateJumpInput } from './DateJumpInput';

type Props = {
  startDate: string;
  todayKey: string;
  onJumpDate: (date: string) => void;
  onCreateHabit: () => void;
};

export function TodayHeader({ startDate, todayKey, onJumpDate, onCreateHabit }: Props) {
  return (
    <section
      className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
      data-testid="today-header"
    >
      <div>
        <p className="text-sm font-medium text-primary">
          Tageweise Erfassung ab {formatShortDate(MIN_TRACKING_DATE)}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Deine Habits</h1>
      </div>

      <div className="flex flex-wrap items-center gap-2" data-testid="today-header-actions">
        <DateJumpInput value={startDate} max={todayKey} onChange={onJumpDate} />
        {startDate < todayKey ? (
          <Button type="button" variant="outline" size="sm" onClick={() => onJumpDate(todayKey)}>
            <RotateCcw className="h-3.5 w-3.5" />
            Zurück zu heute
          </Button>
        ) : null}
        <Button onClick={onCreateHabit} className="w-full sm:w-auto">
          <Plus className="h-4 w-4" />
          Neuer Habit
        </Button>
      </div>
    </section>
  );
}
