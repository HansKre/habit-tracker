import { LegendItem } from '@/components/common/LegendItem';
import { UntrackedLegendItem } from '@/components/common/UntrackedLegendItem';
import type { HabitTypeFlags } from '@/lib/use-habit-type-flags';
import { CommentMarkersLegend } from './CommentMarkersLegend';

type Props = {
  flags: HabitTypeFlags;
  showCommentMarkers: boolean;
};

export function CalendarLegend({ flags, showCommentMarkers }: Props) {
  return (
    <div
      className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground"
      data-testid="calendar-legend"
    >
      <LegendItem
        marker={<span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />}
      >
        Ausgefüllter Punkt = Erledigt (oder 0)
      </LegendItem>
      {showCommentMarkers ? <CommentMarkersLegend /> : null}
      {flags.hasSmallCounterHabit ? (
        <LegendItem
          marker={
            <span
              className="inline-flex h-3.5 min-w-[14px] items-center justify-center rounded bg-rose-500 px-[3px] text-[9px] font-bold text-white"
              aria-hidden="true"
            >
              2
            </span>
          }
        >
          Kleiner Zähler (&gt; 0)
        </LegendItem>
      ) : null}
      {flags.hasLargeCounterHabit ? (
        <LegendItem
          marker={
            <span className="inline-block h-2 w-2 rounded-[2px] bg-rose-500" aria-hidden="true" />
          }
        >
          Großer Zähler (&gt; 0)
        </LegendItem>
      ) : null}
      <UntrackedLegendItem />
    </div>
  );
}
