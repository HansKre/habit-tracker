import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

type Props = {
  icon: LucideIcon;
  iconClassName: string;
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  className?: string;
};

export function StatTile({ icon: Icon, iconClassName, label, value, hint, className }: Props) {
  return (
    <div className={cn('rounded-xl border p-2.5', className)} data-testid="stat-tile">
      <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
        <Icon className={cn('h-3.5 w-3.5', iconClassName)} aria-hidden="true" />
        {label}
      </div>
      <div className="mt-1 text-base font-bold tabular-nums">{value}</div>
      {hint ? <p className="text-[10px] text-muted-foreground tabular-nums">{hint}</p> : null}
    </div>
  );
}
