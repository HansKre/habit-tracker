import { Loader2 } from 'lucide-react';
import { MIN_TRACKING_DATE } from '@shared/schemas';
import { Button } from '@/components/ui/button';
import { formatShortDate } from '@/lib/date-format';

export type FeedSentinelState = {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  onLoadMore: () => void;
};

type Props = FeedSentinelState;

export function FeedSentinelContent({ hasNextPage, isFetchingNextPage, onLoadMore }: Props) {
  if (isFetchingNextPage) {
    return (
      <div
        className="flex items-center gap-2 text-xs text-muted-foreground"
        data-testid="feed-loading"
      >
        <Loader2 className="h-4 w-4 animate-spin" />
        Lade ältere Tage…
      </div>
    );
  }
  if (hasNextPage) {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onLoadMore}
        data-testid="feed-load-more"
      >
        Ältere Tage laden
      </Button>
    );
  }
  return (
    <p className="text-xs text-muted-foreground" data-testid="feed-end">
      Anfang erreicht · {formatShortDate(MIN_TRACKING_DATE)}
    </p>
  );
}
