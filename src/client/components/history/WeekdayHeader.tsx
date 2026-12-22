const WEEKDAYS_MON_FIRST = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'] as const;

export function WeekdayHeader() {
  return (
    <div
      className="mb-1 grid grid-cols-7 gap-1 text-center text-[10px] font-medium text-muted-foreground"
      data-testid="weekday-header"
    >
      {WEEKDAYS_MON_FIRST.map((day) => (
        <div key={day} className="py-0.5">
          {day}
        </div>
      ))}
    </div>
  );
}
