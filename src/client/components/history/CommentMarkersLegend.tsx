import { LegendItem } from '@/components/common/LegendItem';

export function CommentMarkersLegend() {
  return (
    <span className="contents" data-testid="comment-markers-legend">
      <LegendItem
        marker={
          <span
            className="h-2 w-2 rounded-full border-[1.5px] border-emerald-500 bg-background"
            aria-hidden="true"
          />
        }
      >
        Hohler Ring = Nicht erfolgreich
      </LegendItem>
      <LegendItem
        marker={
          <span
            className="h-2 w-2 rotate-45 rounded-[1px] bg-emerald-500 ring-[1.5px] ring-red-600 dark:ring-red-400"
            aria-hidden="true"
          />
        }
      >
        Raute mit rotem Ring = Super-Fail
      </LegendItem>
    </span>
  );
}
