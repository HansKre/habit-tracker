type Props = {
  dateKey: string;
};

export function OutOfRangeDayCell({ dateKey }: Props) {
  return (
    <div
      className="flex h-11 flex-col items-center justify-start rounded-lg border border-transparent p-1 text-[11px] text-muted-foreground/35"
      data-testid="out-of-range-day-cell"
    >
      <span className="leading-none tabular-nums">{Number(dateKey.slice(8, 10))}</span>
    </div>
  );
}
