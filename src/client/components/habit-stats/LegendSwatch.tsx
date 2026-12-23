import { cn } from '@/lib/utils';

type Props = {
  className: string;
};

export function LegendSwatch({ className }: Props) {
  return (
    <span
      className={cn('h-2.5 w-2.5 rounded-[3px]', className)}
      aria-hidden="true"
      data-testid="legend-swatch"
    />
  );
}
