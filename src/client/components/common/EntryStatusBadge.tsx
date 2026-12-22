import { OctagonAlert } from 'lucide-react';
import type { HabitType } from '@shared/schemas';
import { getEffectiveCount } from '@shared/stats';
import { Badge } from '@/components/ui/badge';
import { getCommentStatusLabel, type StatusEntry } from '@/lib/entry-status';
import { formatGermanNumber, getSmallCounterTone } from '@/lib/habit-meta';

type Props = {
  habitType: HabitType;
  entry: StatusEntry | undefined;
};

export function EntryStatusBadge({ habitType, entry }: Props) {
  if (!entry) {
    return (
      <Badge variant="outline" data-testid="entry-status-badge">
        Offen
      </Badge>
    );
  }

  if (habitType !== 'comment') {
    const count = getEffectiveCount(entry) ?? 0;
    if (count === 0) {
      return (
        <Badge variant="success" data-testid="entry-status-badge">
          0 · Erfolg
        </Badge>
      );
    }
    return habitType === 'small_counter' ? (
      <Badge className={getSmallCounterTone(count).badgeClass} data-testid="entry-status-badge">
        {count}× Fail
      </Badge>
    ) : (
      <Badge variant="missed" data-testid="entry-status-badge">
        {formatGermanNumber(count)} · Fail
      </Badge>
    );
  }

  const variant =
    entry.status === 'success' ? 'success' : entry.status === 'super_fail' ? 'superFail' : 'missed';
  return (
    <Badge variant={variant} data-testid="entry-status-badge">
      {entry.status === 'super_fail' ? <OctagonAlert className="h-3 w-3" /> : null}
      {getCommentStatusLabel(entry.status)}
    </Badge>
  );
}
