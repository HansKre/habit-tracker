import type { HabitDto } from '@shared/schemas';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { pluralizeDays } from '@/lib/date-format';
import { DrilldownDayItem } from './DrilldownDayItem';
import type { StatDrilldownContent } from './stat-drilldown';

type Props = {
  content: StatDrilldownContent | null;
  habitById: ReadonlyMap<string, HabitDto>;
  onClose: () => void;
  onSelectDay: (dateKey: string) => void;
};

export function StatDrilldownDialog({ content, habitById, onClose, onSelectDay }: Props) {
  return (
    <Dialog open={content !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="max-h-[85vh] max-w-lg overflow-y-auto"
        data-testid="stat-drilldown-dialog"
      >
        {content ? (
          <>
            <DialogHeader>
              <DialogTitle>
                {content.title} · {pluralizeDays(content.days.length)}
              </DialogTitle>
              <DialogDescription>{content.description}</DialogDescription>
            </DialogHeader>
            {content.days.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">{content.emptyText}</p>
            ) : (
              <div className="divide-y" data-testid="stat-drilldown-list">
                {content.days.map((day) => (
                  <DrilldownDayItem
                    key={day.date}
                    day={day}
                    habitById={habitById}
                    onSelect={() => {
                      onClose();
                      onSelectDay(day.date);
                    }}
                  />
                ))}
              </div>
            )}
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
