import { Check, OctagonAlert, X } from 'lucide-react';
import { LegendItem } from '@/components/common/LegendItem';

export function CommentControlsLegend() {
  return (
    <span className="contents" data-testid="comment-controls-legend">
      <LegendItem marker={<Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />}>
        Ja
      </LegendItem>
      <LegendItem marker={<X className="h-3 w-3 text-rose-500" aria-hidden="true" />}>
        Nein
      </LegendItem>
      <LegendItem
        marker={
          <OctagonAlert className="h-3 w-3 text-red-700 dark:text-red-400" aria-hidden="true" />
        }
      >
        Super-Fail
      </LegendItem>
    </span>
  );
}
