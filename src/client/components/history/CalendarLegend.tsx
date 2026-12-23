import { LegendItem } from '@/components/common/LegendItem';
import { UntrackedLegendItem } from '@/components/common/UntrackedLegendItem';
import { CompletionScale } from './CompletionScale';

export function CalendarLegend() {
  return (
    <div
      className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-muted-foreground"
      data-testid="calendar-legend"
    >
      <CompletionScale />
      <LegendItem
        marker={
          <span className="h-3 w-3 rounded border-2 border-red-500 bg-card" aria-hidden="true" />
        }
      >
        Mit Super-Fail
      </LegendItem>
      <UntrackedLegendItem />
    </div>
  );
}
