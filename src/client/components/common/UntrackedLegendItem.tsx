import { LegendItem } from './LegendItem';

type Props = {
  label?: string;
};

export function UntrackedLegendItem({ label = 'Keine Habits erfasst' }: Props) {
  return (
    <LegendItem
      testId="untracked-legend-item"
      marker={
        <span
          className="inline-block h-2.5 w-2.5 rounded-sm border border-dashed border-amber-500/80 bg-amber-500/15"
          aria-hidden="true"
        />
      }
    >
      {label}
    </LegendItem>
  );
}
