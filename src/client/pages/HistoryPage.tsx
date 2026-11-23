import { motion } from 'framer-motion';
import { BarChart3, Flame, Percent, Trophy } from 'lucide-react';
import type { HabitDto } from '@shared/schemas';
import { formatLocalDateKey } from '@shared/stats';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { HABIT_COLOR_META, HabitIconGlyph } from '@/lib/habit-meta';
import { useHabitHistory, useHabitsList } from '@/lib/queries';
import { cn } from '@/lib/utils';

function formatShortGermanDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1);
  return new Intl.DateTimeFormat('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

function HabitHistoryCard({ habit, todayKey, index }: { habit: HabitDto; todayKey: string; index: number }) {
  const { data, isLoading, isError } = useHabitHistory(habit.id, todayKey, 30);
  const colorMeta = HABIT_COLOR_META[habit.color];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: Math.min(index * 0.05, 0.25) }}
    >
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                colorMeta.iconBg,
                colorMeta.iconText,
              )}
            >
              <HabitIconGlyph icon={habit.icon} className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <CardTitle className="truncate text-base">{habit.name}</CardTitle>
              {habit.description ? (
                <p className="truncate text-xs text-muted-foreground">{habit.description}</p>
              ) : null}
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {isLoading ? (
            <div className="h-24 animate-pulse rounded-xl bg-muted/60" />
          ) : isError || !data ? (
            <p className="text-sm text-destructive">Verlauf konnte nicht geladen werden.</p>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border bg-muted/35 p-3">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Flame className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                    Aktuell
                  </div>
                  <p className="mt-1 text-lg font-bold tracking-tight">
                    {data.stats.currentStreak}{' '}
                    <span className="text-xs font-normal text-muted-foreground">
                      {data.stats.currentStreak === 1 ? 'Tag' : 'Tage'}
                    </span>
                  </p>
                </div>

                <div className="rounded-xl border bg-muted/35 p-3">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Trophy className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    Rekord
                  </div>
                  <p className="mt-1 text-lg font-bold tracking-tight">
                    {data.stats.longestStreak}{' '}
                    <span className="text-xs font-normal text-muted-foreground">
                      {data.stats.longestStreak === 1 ? 'Tag' : 'Tage'}
                    </span>
                  </p>
                </div>

                <div className="rounded-xl border bg-muted/35 p-3">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Percent className="h-3.5 w-3.5 text-sky-500" aria-hidden="true" />
                    30-Tage-Quote
                  </div>
                  <p className="mt-1 text-lg font-bold tracking-tight">
                    {data.stats.successRate30Days} %
                  </p>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
                  <span>Letzte 30 Tage</span>
                  <span>
                    {data.stats.completedDays30} erledigt · {data.stats.missedDays30} verpasst
                  </span>
                </div>

                <div
                  className="grid grid-cols-10 gap-1.5 sm:grid-cols-[repeat(15,minmax(0,1fr))]"
                  role="list"
                  aria-label={`30-Tage-Verlauf für ${habit.name}`}
                >
                  {data.days.map((day) => {
                    const statusLabel =
                      day.status === 'success'
                        ? 'Erledigt'
                        : day.status === 'missed'
                          ? 'Nicht erfolgreich'
                          : 'Offen';
                    return (
                      <Tooltip key={day.date}>
                        <TooltipTrigger asChild>
                          <button
                            type="button"
                            role="listitem"
                            aria-label={`${formatShortGermanDate(day.date)}: ${statusLabel}`}
                            className={cn(
                              'h-7 w-full rounded-md border transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                              day.status === 'success' &&
                                'border-emerald-600/30 bg-emerald-500 text-white dark:bg-emerald-500/85',
                              day.status === 'missed' &&
                                'border-rose-500/30 bg-rose-500/20 text-rose-700 dark:bg-rose-500/25 dark:text-rose-300',
                              day.status === 'open' && 'border-border bg-muted/50',
                            )}
                          />
                        </TooltipTrigger>
                        <TooltipContent>
                          <span className="font-medium">{formatShortGermanDate(day.date)}</span> ·{' '}
                          {statusLabel}
                        </TooltipContent>
                      </Tooltip>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

export function HistoryPage() {
  const todayKey = formatLocalDateKey();
  const { data, isLoading, isError } = useHabitsList(false);
  const habits = data?.habits ?? [];

  return (
    <TooltipProvider delayDuration={150}>
      <div className="space-y-6">
        <div>
          <p className="text-sm font-medium text-primary">Rückblick & Konstanz</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            Historie & Statistik
          </h1>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[0, 1].map((item) => (
              <div key={item} className="h-52 animate-pulse rounded-xl border bg-card/60" />
            ))}
          </div>
        ) : isError ? (
          <EmptyState
            icon={BarChart3}
            title="Statistiken nicht verfügbar"
            description="Deine Habit-Statistiken konnten gerade nicht geladen werden."
          />
        ) : habits.length === 0 ? (
          <EmptyState
            icon={BarChart3}
            title="Noch keine Verlaufsdaten"
            description="Sobald du auf der Heute-Seite deinen ersten Habit anlegst, erscheinen hier deine Streaks und 30-Tage-Übersichten."
          />
        ) : (
          <div className="space-y-4">
            {habits.map((habit, index) => (
              <HabitHistoryCard key={habit.id} habit={habit} todayKey={todayKey} index={index} />
            ))}
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}
