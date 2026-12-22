import type { HabitDto } from '@shared/schemas';
import { HabitBadgeIcon } from '@/components/common/HabitBadgeIcon';

type Props = {
  habit: HabitDto;
};

export function HabitTileHeader({ habit }: Props) {
  return (
    <div className="flex min-w-0 items-center gap-2" data-testid="habit-tile-header">
      <HabitBadgeIcon habit={habit} />
      <span className="truncate text-sm font-medium">{habit.name}</span>
    </div>
  );
}
