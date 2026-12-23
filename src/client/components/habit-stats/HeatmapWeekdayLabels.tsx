const WEEKDAY_LABELS = ['Mo', '', 'Mi', '', 'Fr', '', 'So'] as const;

/** First grid column: empty month-label slot plus weekday names. */
export function HeatmapWeekdayLabels() {
  return (
    <div className="contents" aria-hidden="true" data-testid="heatmap-weekday-labels">
      <span />
      {WEEKDAY_LABELS.map((label, idx) => (
        <span
          key={idx}
          className="flex items-center pr-1 text-[9px] leading-none text-muted-foreground"
        >
          {label}
        </span>
      ))}
    </div>
  );
}
