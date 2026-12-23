import type { ReactNode } from 'react';
import type { HabitDto } from '@shared/schemas';
import { HabitBadgeIcon } from '@/components/common/HabitBadgeIcon';
import { Badge } from '@/components/ui/badge';
import { HABIT_TYPE_META } from '@/lib/habit-meta';
import { BackToHistoryLink } from './BackToHistoryLink';

type Props = {
  habit: HabitDto;
  year: number;
  actions: ReactNode;
};

export function HabitDetailHeader({ habit, year, actions }: Props) {
  return (
    <section className="space-y-3" data-testid="habit-detail-header">
      <BackToHistoryLink year={year} />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-3">
          <HabitBadgeIcon habit={habit} className="h-11 w-11 rounded-xl" iconClassName="h-6 w-6" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">{habit.name}</h1>
              {habit.archivedAt !== null ? <Badge variant="outline">Archiviert</Badge> : null}
            </div>
            <p className="text-sm text-muted-foreground">
              {habit.description ?? HABIT_TYPE_META[habit.habitType].label}
            </p>
          </div>
        </div>
        {actions}
      </div>
    </section>
  );
}
