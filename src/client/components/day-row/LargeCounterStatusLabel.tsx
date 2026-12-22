import type { EntryStatus } from '@shared/schemas';
import { cn } from '@/lib/utils';

type Props = {
  status: EntryStatus | null;
};

export function LargeCounterStatusLabel({ status }: Props) {
  if (status !== 'success' && status !== 'missed') {
    return null;
  }
  const isSuccess = status === 'success';
  return (
    <span
      data-testid="large-counter-status-label"
      className={cn(
        'mr-0.5 hidden text-[11px] font-medium sm:inline',
        isSuccess ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300',
      )}
    >
      {isSuccess ? 'Erfolg' : 'Fail'}
    </span>
  );
}
