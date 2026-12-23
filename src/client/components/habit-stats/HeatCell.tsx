import { cn } from '@/lib/utils';

type Props = {
  className: string;
  label: string;
  isToday: boolean;
  isHidden: boolean;
  onSelect?: () => void;
};

const BASE_CLASS = 'block aspect-square w-full rounded-[3px]';

export function HeatCell({ className, label, isToday, isHidden, onSelect }: Props) {
  if (isHidden) {
    return <span className={BASE_CLASS} aria-hidden="true" data-testid="heat-cell-hidden" />;
  }

  const cellClass = cn(
    BASE_CLASS,
    className,
    isToday && 'ring-2 ring-primary ring-offset-1 ring-offset-card',
  );

  if (onSelect) {
    return (
      <button
        type="button"
        title={label}
        aria-label={label}
        onClick={onSelect}
        className={cn(
          cellClass,
          'transition-transform hover:scale-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        )}
        data-testid="heat-cell"
      />
    );
  }

  return <span title={label} className={cellClass} data-testid="heat-cell" />;
}
