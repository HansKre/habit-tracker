import { CalendarCheck2, MessageSquareText, OctagonAlert, Pencil } from 'lucide-react';
import type { CalendarEntryDto, HabitDto } from '@shared/schemas';
import { getEffectiveCount } from '@shared/stats';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  formatGermanNumber,
  getSmallCounterTone,
  HABIT_COLOR_META,
  HabitIconGlyph,
} from '@/lib/habit-meta';
import { cn } from '@/lib/utils';

interface DayDetailDialogProps {
  date: string | null;
  onOpenChange: (open: boolean) => void;
  habits: HabitDto[];
  entries: CalendarEntryDto[];
  onEditDay: (date: string) => void;
}

function formatGermanDateHeading(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1);
  return new Intl.DateTimeFormat('de-DE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function DayDetailDialog({
  date,
  onOpenChange,
  habits,
  entries,
  onEditDay,
}: DayDetailDialogProps) {
  const entryByHabitId = new Map<string, CalendarEntryDto>();
  for (const entry of entries) {
    entryByHabitId.set(entry.habitId, entry);
  }

  const visibleHabits = habits.filter(
    (habit) => habit.archivedAt === null || entryByHabitId.has(habit.id),
  );

  return (
    <Dialog open={date !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
        {date ? (
          <>
            <DialogHeader>
              <div className="flex flex-wrap items-center gap-2 pr-6">
                <DialogTitle className="capitalize">
                  {formatGermanDateHeading(date)}
                </DialogTitle>
                {entries.length === 0 ? (
                  <Badge
                    variant="outline"
                    className="border-amber-500/60 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                  >
                    Keine Habits erfasst
                  </Badge>
                ) : null}
              </div>
              <DialogDescription>
                Tagesübersicht deiner erfassten Habits und Kommentare.
              </DialogDescription>
            </DialogHeader>

            {visibleHabits.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed py-8 text-center text-sm text-muted-foreground">
                <CalendarCheck2 className="h-6 w-6 text-muted-foreground/70" />
                <p>Für diesen Tag sind noch keine Habits vorhanden.</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {visibleHabits.map((habit) => {
                  const entry = entryByHabitId.get(habit.id);
                  const colorMeta = HABIT_COLOR_META[habit.color];
                  const effectiveCount = entry ? getEffectiveCount(entry) : null;
                  const smallTone =
                    habit.habitType === 'small_counter' && effectiveCount !== null
                      ? getSmallCounterTone(effectiveCount)
                      : null;

                  return (
                    <div
                      key={habit.id}
                      className={cn(
                        'rounded-xl border border-l-4 p-3',
                        colorMeta.borderAccent,
                        entry?.status === 'success' && 'bg-emerald-500/[0.04]',
                        entry?.status === 'missed' && 'bg-rose-500/[0.04]',
                        entry?.status === 'super_fail' &&
                          'border-red-700/40 bg-red-600/[0.09] dark:bg-red-500/[0.12]',
                      )}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={cn(
                              'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                              colorMeta.iconBg,
                              colorMeta.iconText,
                            )}
                          >
                            <HabitIconGlyph icon={habit.icon} className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{habit.name}</p>
                            {habit.archivedAt !== null ? (
                              <span className="text-[11px] text-muted-foreground">Archiviert</span>
                            ) : null}
                          </div>
                        </div>

                        {!entry ? (
                          <Badge variant="outline">Offen</Badge>
                        ) : habit.habitType === 'small_counter' ? (
                          effectiveCount === 0 ? (
                            <Badge variant="success">0 · Erfolg</Badge>
                          ) : (
                            <Badge className={smallTone?.badgeClass}>
                              {effectiveCount}× Fail
                            </Badge>
                          )
                        ) : habit.habitType === 'large_counter' ? (
                          effectiveCount === 0 ? (
                            <Badge variant="success">0 · Erfolg</Badge>
                          ) : (
                            <Badge variant="missed">
                              {formatGermanNumber(effectiveCount ?? 0)} · Fail
                            </Badge>
                          )
                        ) : entry.status === 'success' ? (
                          <Badge variant="success">Erledigt</Badge>
                        ) : entry.status === 'super_fail' ? (
                          <Badge variant="superFail">
                            <OctagonAlert className="h-3 w-3" />
                            Super-Fail
                          </Badge>
                        ) : (
                          <Badge variant="missed">Nicht erfolgreich</Badge>
                        )}
                      </div>

                      {habit.habitType === 'small_counter' &&
                      effectiveCount !== null &&
                      effectiveCount > 0 &&
                      smallTone ? (
                        <div className="mt-2 flex items-center gap-1" aria-hidden="true">
                          {Array.from({ length: Math.min(effectiveCount, 8) }).map((_, idx) => (
                            <span
                              key={idx}
                              className={cn('h-2 w-2 rounded-full', smallTone.dotClass)}
                            />
                          ))}
                          {effectiveCount > 8 ? (
                            <span
                              className={cn(
                                'text-[11px] font-semibold tabular-nums',
                                smallTone.textClass,
                              )}
                            >
                              +{effectiveCount - 8}
                            </span>
                          ) : null}
                        </div>
                      ) : null}

                      {entry?.note ? (
                        <div className="mt-2 flex items-start gap-2 rounded-lg bg-muted/50 px-2.5 py-2 text-xs text-muted-foreground">
                          <MessageSquareText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                          <p className="whitespace-pre-wrap break-words">{entry.note}</p>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Schließen
              </Button>
              <Button
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  onEditDay(date);
                }}
              >
                <Pencil className="h-4 w-4" />
                Tag bearbeiten
              </Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
