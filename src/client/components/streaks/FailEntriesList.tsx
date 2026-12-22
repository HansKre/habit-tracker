import { useMemo, useState } from 'react';
import { SegmentedToggle } from '@/components/common/SegmentedToggle';
import { FailEntryItem } from './FailEntryItem';
import type { FailEntry } from './types';

type FailSort = 'highest' | 'newest';

type Props = {
  year: number;
  failEntries: FailEntry[];
  maxCount: number;
  onSelectDay: (dateKey: string) => void;
};

const SORT_OPTIONS = [
  { value: 'highest', label: 'Höchste' },
  { value: 'newest', label: 'Neueste' },
] as const;

const MAX_ITEMS = 12;

export function FailEntriesList({ year, failEntries, maxCount, onSelectDay }: Props) {
  const [sortBy, setSortBy] = useState<FailSort>('highest');

  const sortedEntries = useMemo(() => {
    const list = [...failEntries];
    if (sortBy === 'highest') {
      list.sort((a, b) => b.count - a.count || b.date.localeCompare(a.date));
    } else {
      list.sort((a, b) => b.date.localeCompare(a.date));
    }
    return list.slice(0, MAX_ITEMS);
  }, [failEntries, sortBy]);

  const safeMax = Math.max(1, maxCount);

  return (
    <div className="rounded-xl border bg-background/70 p-3" data-testid="fail-entries-list">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Tageswerte (&gt; 0)
        </p>
        {sortedEntries.length > 1 ? (
          <SegmentedToggle
            value={sortBy}
            options={SORT_OPTIONS}
            onChange={setSortBy}
            size="xs"
            ariaLabel="Tageswerte sortieren"
          />
        ) : null}
      </div>
      {sortedEntries.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted-foreground">
          Keine Werte über 0 in {year} erfasst.
        </p>
      ) : (
        <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
          {sortedEntries.map((entry) => (
            <FailEntryItem
              key={entry.date}
              entry={entry}
              maxCount={safeMax}
              onSelect={() => onSelectDay(entry.date)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
