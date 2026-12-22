import type { Ref } from 'react';
import { FeedSentinelContent, type FeedSentinelState } from './FeedSentinelContent';

type Props = FeedSentinelState & {
  ref: Ref<HTMLDivElement>;
};

/** End of the day feed: triggers infinite scroll and shows its state. */
export function FeedSentinel({ ref, ...contentProps }: Props) {
  return (
    <div ref={ref} className="flex justify-center py-4" data-testid="feed-sentinel">
      <FeedSentinelContent {...contentProps} />
    </div>
  );
}
