import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { YearStatCardOverlayButton } from './YearStatCardOverlayButton';

type Props = {
  icon: LucideIcon;
  iconClassName?: string;
  label: string;
  value: ReactNode;
  footer?: ReactNode;
  tone?: 'default' | 'warning';
  /** Makes the whole card clickable (e.g. to open a drill-down list). */
  onClick?: () => void;
};

export function YearStatCard({
  icon: Icon,
  iconClassName,
  label,
  value,
  footer,
  tone = 'default',
  onClick,
}: Props) {
  const isWarning = tone === 'warning';
  return (
    <Card
      className={cn(
        'relative p-3 sm:p-4',
        isWarning && 'border-amber-500/30 bg-amber-500/[0.04]',
        onClick && 'hover:border-primary/40 hover:shadow-md',
      )}
      data-testid="year-stat-card"
    >
      {onClick ? <YearStatCardOverlayButton label={label} onClick={onClick} /> : null}
      <div
        className={cn(
          'flex items-center gap-1.5 text-xs',
          isWarning ? 'text-amber-700 dark:text-amber-300' : 'text-muted-foreground',
        )}
      >
        <Icon className={cn('h-3.5 w-3.5', iconClassName)} aria-hidden="true" />
        {label}
      </div>
      <p
        className={cn(
          'mt-1.5 text-xl font-bold sm:text-2xl tracking-tight tabular-nums',
          isWarning && 'text-amber-700 dark:text-amber-300',
        )}
      >
        {value}
      </p>
      {footer}
    </Card>
  );
}
