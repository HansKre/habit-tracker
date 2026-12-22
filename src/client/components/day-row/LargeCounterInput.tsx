import { useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';
import type { EntryStatus } from '@shared/schemas';
import { formatGermanNumber } from '@/lib/habit-meta';
import { cn } from '@/lib/utils';

type Props = {
  label: string;
  count: number | null;
  status: EntryStatus | null;
  isImplicitSuccess: boolean;
  /** Called with the parsed value, or null when the field was cleared. */
  onCommit: (value: number | null) => void;
};

const MAX_COUNT = 1_000_000;

function getTitle(status: EntryStatus | null, count: number | null, isImplicitSuccess: boolean) {
  if (isImplicitSuccess) {
    return '0 (automatisch Erfolg · Wert > 0 als Fail eingeben)';
  }
  if (status === null) {
    return 'Eingabe speichert Wert (0 = Erfolg, > 0 = Fail)';
  }
  return `${formatGermanNumber(count ?? 0)} (${status === 'success' ? 'Erfolg' : 'Fail'})`;
}

export function LargeCounterInput({ label, count, status, isImplicitSuccess, onCommit }: Props) {
  const [isFocused, setIsFocused] = useState(false);
  const [draft, setDraft] = useState('');
  const escapedRef = useRef(false);

  const displayValue = isFocused ? draft : count !== null ? String(count) : '0';

  function handleFocus(e: FocusEvent<HTMLInputElement>) {
    escapedRef.current = false;
    setDraft(count !== null ? String(count) : '0');
    setIsFocused(true);
    e.currentTarget.select();
  }

  function handleBlur() {
    setIsFocused(false);
    if (escapedRef.current) {
      escapedRef.current = false;
      return;
    }
    const trimmed = draft.trim();
    if (trimmed === '') {
      onCommit(null);
      return;
    }
    const parsed = Number.parseInt(trimmed, 10);
    if (!Number.isNaN(parsed)) {
      onCommit(Math.min(MAX_COUNT, Math.max(0, parsed)));
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.currentTarget.blur();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      escapedRef.current = true;
      setIsFocused(false);
      e.currentTarget.blur();
    }
  }

  return (
    <input
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      value={displayValue}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      onChange={(e) => {
        const digits = e.target.value.replace(/[^0-9]/g, '');
        setDraft(digits === '' ? '' : String(Math.min(MAX_COUNT, Number.parseInt(digits, 10))));
      }}
      aria-label={label}
      title={getTitle(status, count, isImplicitSuccess)}
      data-testid="large-counter-input"
      className={cn(
        'h-8 w-24 rounded-lg border px-2 text-right text-base font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7 sm:text-xs',
        status === 'success'
          ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
          : status === 'missed'
            ? 'border-rose-500/60 bg-rose-500/10 text-rose-700 dark:text-rose-300'
            : 'border-input bg-background/80 text-muted-foreground focus:text-foreground',
      )}
    />
  );
}
