type Props = {
  label: string | null;
};

export function HeatmapMonthLabel({ label }: Props) {
  return (
    <span
      className="h-3.5 overflow-visible whitespace-nowrap text-[10px] leading-none text-muted-foreground"
      data-testid="heatmap-month-label"
    >
      {label}
    </span>
  );
}
