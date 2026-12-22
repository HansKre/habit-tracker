import { cn } from '@/lib/utils';

type Option<T extends string> = {
  value: T;
  label: string;
};

type Props<T extends string> = {
  value: T;
  options: ReadonlyArray<Option<T>>;
  onChange: (value: T) => void;
  size?: 'sm' | 'xs';
  ariaLabel: string;
};

export function SegmentedToggle<T extends string>({
  value,
  options,
  onChange,
  size = 'sm',
  ariaLabel,
}: Props<T>) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      data-testid="segmented-toggle"
      className={cn(
        'flex items-center gap-1 border bg-muted/40',
        size === 'sm' ? 'rounded-lg p-1' : 'rounded-md p-0.5',
      )}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            'font-medium transition-colors',
            size === 'sm' ? 'rounded-md px-2.5 py-1 text-xs' : 'rounded px-1.5 py-0.5 text-[10px]',
            value === option.value
              ? 'bg-background text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
