import { Check, X } from 'lucide-react';
import { UntrackedLegendItem } from '@/components/common/UntrackedLegendItem';
import type { HabitTypeFlags } from '@/lib/use-habit-type-flags';
import { CommentControlsLegend } from './CommentControlsLegend';

type Props = {
  flags: HabitTypeFlags;
};

/** Explains the tile buttons for the habit types in use. */
export function ControlsLegend({ flags }: Props) {
  return (
    <div
      className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground"
      data-testid="controls-legend"
    >
      {flags.hasCommentHabit ? <CommentControlsLegend /> : null}
      {flags.hasSmallCounterHabit ? (
        <span className="inline-flex items-center gap-1">
          <X className="h-3 w-3 text-rose-500" aria-hidden="true" /> +1 Zähler ·{' '}
          <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" /> −1 (0 = automatisch
          Erfolg)
        </span>
      ) : null}
      {flags.hasLargeCounterHabit ? (
        <span className="inline-flex items-center gap-1">
          Zahlenfeld: 0 = automatisch Erfolg · &gt; 0 = Fail
        </span>
      ) : null}
      <UntrackedLegendItem label="Nicht erfasst" />
    </div>
  );
}
