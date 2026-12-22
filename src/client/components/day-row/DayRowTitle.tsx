import { formatDayLabel } from '@/lib/date-format';

type Props = {
  date: string;
  isToday: boolean;
  isYesterday: boolean;
};

export function DayRowTitle({ date, isToday, isYesterday }: Props) {
  const formattedDate = formatDayLabel(date);
  if (!isToday && !isYesterday) {
    return (
      <h2 className="text-sm font-semibold capitalize tracking-tight" data-testid="day-row-title">
        {formattedDate}
      </h2>
    );
  }
  return (
    <span className="contents" data-testid="day-row-title">
      {isToday ? (
        <h2 className="text-base font-bold tracking-tight text-primary">Heute</h2>
      ) : (
        <h2 className="text-base font-semibold tracking-tight">Gestern</h2>
      )}
      <span className="text-xs capitalize text-muted-foreground">· {formattedDate}</span>
    </span>
  );
}
