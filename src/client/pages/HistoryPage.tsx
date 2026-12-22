import { useMemo, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import {
  AlertCircle,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { MIN_TRACKING_DATE, MIN_TRACKING_YEAR, type CalendarEntryDto, type HabitDto } from '@shared/schemas';
import {
  buildMonthDateKeys,
  calculateYearDayStats,
  expandImplicitCounterEntries,
  formatLocalDateKeyFromMs,
  getEffectiveCount,
  getMonthWeekdayOffsetMondayFirst,
} from '@shared/stats';
import { DayDetailDialog } from '@/components/DayDetailDialog';
import { WinningStreaksPanel } from '@/components/WinningStreaksPanel';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  formatCompactCount,
  formatGermanNumber,
  getLargeCounterTone,
  getSmallCounterTone,
  HABIT_COLOR_META,
} from '@/lib/habit-meta';
import { useMergedCalendars, useYearCalendar } from '@/lib/queries';
import { useTodayKey } from '@/lib/use-today-key';
import { cn } from '@/lib/utils';

const WEEKDAYS_MON_FIRST = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'] as const;
const MONTH_NAMES = [
  'Januar',
  'Februar',
  'März',
  'April',
  'Mai',
  'Juni',
  'Juli',
  'August',
  'September',
  'Oktober',
  'November',
  'Dezember',
] as const;

function formatShortGermanDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1);
  return new Intl.DateTimeFormat('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

interface MonthCalendarCardProps {
  year: number;
  monthIndex0: number;
  todayKey: string;
  habits: HabitDto[];
  habitById: ReadonlyMap<string, HabitDto>;
  maxCountByHabitId: ReadonlyMap<string, number>;
  entriesByDate: Record<string, CalendarEntryDto[]>;
  highlightedHabitId: string | null;
  onSelectDay: (dateKey: string) => void;
}

function MonthCalendarCard({
  year,
  monthIndex0,
  todayKey,
  habits,
  habitById,
  maxCountByHabitId,
  entriesByDate,
  highlightedHabitId,
  onSelectDay,
}: MonthCalendarCardProps) {
  const monthDays = useMemo(() => buildMonthDateKeys(year, monthIndex0), [year, monthIndex0]);
  const offset = useMemo(
    () => getMonthWeekdayOffsetMondayFirst(year, monthIndex0),
    [year, monthIndex0],
  );
  const habitOrderIndex = useMemo(() => {
    const map = new Map<string, number>();
    habits.forEach((habit, idx) => map.set(habit.id, idx));
    return map;
  }, [habits]);

  const monthStats = useMemo(() => {
    let elapsed = 0;
    let tracked = 0;
    for (const dateKey of monthDays) {
      if (dateKey >= MIN_TRACKING_DATE && dateKey <= todayKey) {
        elapsed += 1;
        if ((entriesByDate[dateKey]?.length ?? 0) > 0) {
          tracked += 1;
        }
      }
    }
    return { elapsed, tracked, untracked: elapsed - tracked };
  }, [monthDays, todayKey, entriesByDate]);

  return (
    <Card>
      <CardHeader className="pb-2.5 pt-4">
        <div className="flex items-baseline justify-between gap-2">
          <CardTitle className="text-base font-semibold">{MONTH_NAMES[monthIndex0]}</CardTitle>
          {monthStats.elapsed > 0 ? (
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {monthStats.tracked}/{monthStats.elapsed} erfasst
              {monthStats.untracked > 0 ? (
                <span className="text-amber-600 dark:text-amber-400">
                  {' '}
                  · {monthStats.untracked} offen
                </span>
              ) : null}
            </span>
          ) : (
            <span className="text-[11px] text-muted-foreground">Zukunft</span>
          )}
        </div>
      </CardHeader>

      <CardContent className="pb-4">
        <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[10px] font-medium text-muted-foreground">
          {WEEKDAYS_MON_FIRST.map((day) => (
            <div key={day} className="py-0.5">
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: offset }).map((_, idx) => (
            <div key={`pad-${idx}`} aria-hidden="true" />
          ))}

          {monthDays.map((dateKey) => {
            const dayNumber = Number(dateKey.slice(8, 10));
            const isOutOfRange = dateKey < MIN_TRACKING_DATE || dateKey > todayKey;

            if (isOutOfRange) {
              return (
                <div
                  key={dateKey}
                  className="flex h-11 flex-col items-center justify-start rounded-lg border border-transparent p-1 text-[11px] text-muted-foreground/35"
                >
                  <span className="leading-none tabular-nums">{dayNumber}</span>
                </div>
              );
            }

            const rawEntries = entriesByDate[dateKey] ?? [];
            const sortedEntries = [...rawEntries].sort(
              (a, b) =>
                (habitOrderIndex.get(a.habitId) ?? Number.MAX_SAFE_INTEGER) -
                (habitOrderIndex.get(b.habitId) ?? Number.MAX_SAFE_INTEGER),
            );
            const isUntracked = sortedEntries.length === 0;
            const hasSuperFail = sortedEntries.some((entry) => entry.status === 'super_fail');
            const highlightedHabit =
              highlightedHabitId !== null ? (habitById.get(highlightedHabitId) ?? null) : null;
            const highlightedHabitEntry =
              highlightedHabitId !== null
                ? sortedEntries.find((entry) => entry.habitId === highlightedHabitId)
                : undefined;
            const isHighlightedCounterMode =
              highlightedHabit !== null && highlightedHabit.habitType !== 'comment';
            const highlightedCounterValue =
              isHighlightedCounterMode && highlightedHabitEntry
                ? (getEffectiveCount(highlightedHabitEntry) ?? 0)
                : null;
            const highlightedCounterTone =
              isHighlightedCounterMode && highlightedCounterValue !== null
                ? highlightedHabit.habitType === 'small_counter'
                  ? getSmallCounterTone(highlightedCounterValue)
                  : getLargeCounterTone(
                      highlightedCounterValue,
                      maxCountByHabitId.get(highlightedHabit.id) ?? 1,
                    )
                : null;
            const isHighlightedHabitSuccess = highlightedHabitEntry?.status === 'success';
            const highlightedHabitColor = highlightedHabit
              ? HABIT_COLOR_META[highlightedHabit.color]
              : null;
            const isToday = dateKey === todayKey;

            const maxVisibleDots = sortedEntries.length > 8 ? 7 : sortedEntries.length;
            const visibleEntries = sortedEntries.slice(0, maxVisibleDots);
            const overflowCount = sortedEntries.length - visibleEntries.length;

            return (
              <Tooltip key={dateKey}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => onSelectDay(dateKey)}
                    aria-label={`${formatShortGermanDate(dateKey)}: ${
                      isUntracked
                        ? 'Keine Habits erfasst'
                        : `${sortedEntries.length} ${
                            sortedEntries.length === 1 ? 'Habit' : 'Habits'
                          } erfasst`
                    }`}
                    className={cn(
                      'flex h-11 flex-col items-center justify-between rounded-lg border p-1 transition-all hover:scale-[1.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      highlightedCounterTone
                        ? highlightedCounterTone.cellClass
                        : isUntracked
                          ? 'border-dashed border-amber-500/70 bg-amber-500/[0.08] hover:bg-amber-500/15'
                          : isHighlightedHabitSuccess && highlightedHabitColor
                            ? cn(
                                'bg-emerald-500/[0.12] hover:bg-emerald-500/[0.18]',
                                highlightedHabitColor.dotBorder,
                              )
                            : hasSuperFail
                              ? 'border-red-500/50 bg-red-500/[0.06] hover:bg-red-500/[0.12]'
                              : 'border-border bg-card hover:bg-accent/60',
                      isToday && 'ring-2 ring-primary/60',
                    )}
                  >
                    <span
                      className={cn(
                        'text-[10px] font-semibold leading-none tabular-nums',
                        isToday ? 'text-primary' : 'text-foreground/85',
                      )}
                    >
                      {dayNumber}
                    </span>

                    {isHighlightedCounterMode ? (
                      highlightedCounterValue !== null && highlightedCounterTone ? (
                        <span
                          className={cn(
                            'text-[11px] font-bold leading-none tabular-nums',
                            highlightedCounterTone.textClass,
                          )}
                        >
                          {highlightedCounterValue === 0
                            ? '0'
                            : highlightedHabit.habitType === 'small_counter'
                              ? highlightedCounterValue
                              : formatCompactCount(highlightedCounterValue)}
                        </span>
                      ) : isUntracked ? (
                        <span
                          className="mb-0.5 h-1.5 w-1.5 rounded-full bg-amber-500"
                          aria-hidden="true"
                        />
                      ) : (
                        <span className="text-[10px] leading-none text-muted-foreground/40">·</span>
                      )
                    ) : isUntracked ? (
                      <span
                        className="mb-0.5 h-1.5 w-1.5 rounded-full bg-amber-500"
                        aria-hidden="true"
                      />
                    ) : (
                      <div className="flex max-w-full flex-wrap items-center justify-center gap-[2px]">
                        {visibleEntries.map((entry) => {
                          const habit = habitById.get(entry.habitId);
                          const habitType = habit?.habitType ?? 'comment';
                          const colorMeta = HABIT_COLOR_META[habit?.color ?? 'emerald'];
                          const dimmed =
                            highlightedHabitId !== null && entry.habitId !== highlightedHabitId;

                          if (habitType !== 'comment') {
                            const count = getEffectiveCount(entry) ?? 0;
                            if (count === 0) {
                              return (
                                <span
                                  key={entry.habitId}
                                  className={cn(
                                    'h-1.5 w-1.5 rounded-full transition-opacity',
                                    colorMeta.swatch,
                                    dimmed && 'opacity-20',
                                  )}
                                />
                              );
                            }

                            const tone =
                              habitType === 'small_counter'
                                ? getSmallCounterTone(count)
                                : getLargeCounterTone(
                                    count,
                                    maxCountByHabitId.get(entry.habitId) ?? 1,
                                  );

                            if (habitType === 'small_counter' || visibleEntries.length <= 2) {
                              return (
                                <span
                                  key={entry.habitId}
                                  className={cn(
                                    'inline-flex h-3.5 min-w-[14px] items-center justify-center rounded px-[3px] text-[9px] font-bold leading-none tabular-nums transition-opacity',
                                    tone.pillClass,
                                    dimmed && 'opacity-20',
                                  )}
                                >
                                  {habitType === 'small_counter'
                                    ? count
                                    : formatCompactCount(count)}
                                </span>
                              );
                            }

                            return (
                              <span
                                key={entry.habitId}
                                className={cn(
                                  'h-2 w-2 rounded-[2px] transition-opacity',
                                  tone.dotClass,
                                  dimmed && 'opacity-20',
                                )}
                              />
                            );
                          }

                          return (
                            <span
                              key={entry.habitId}
                              className={cn(
                                'h-1.5 w-1.5 transition-opacity',
                                entry.status === 'success'
                                  ? cn('rounded-full', colorMeta.swatch)
                                  : entry.status === 'super_fail'
                                    ? cn(
                                        'rotate-45 rounded-[1px] ring-[1.5px] ring-red-600 dark:ring-red-400',
                                        colorMeta.swatch,
                                      )
                                    : cn(
                                        'rounded-full border-[1.5px] bg-background',
                                        colorMeta.dotBorder,
                                      ),
                                dimmed && 'opacity-20',
                              )}
                            />
                          );
                        })}
                        {overflowCount > 0 ? (
                          <span className="text-[8px] font-bold leading-none text-muted-foreground">
                            +{overflowCount}
                          </span>
                        ) : null}
                      </div>
                    )}
                  </button>
                </TooltipTrigger>

                <TooltipContent className="max-w-xs space-y-1.5 p-2.5">
                  <p className="text-xs font-semibold">{formatShortGermanDate(dateKey)}</p>
                  {isUntracked ? (
                    <p className="text-xs text-amber-600 dark:text-amber-400">
                      Keine Habits erfasst
                    </p>
                  ) : (
                    <ul className="space-y-1">
                      {sortedEntries.map((entry) => {
                        const habit = habitById.get(entry.habitId);
                        const habitType = habit?.habitType ?? 'comment';
                        const colorMeta = HABIT_COLOR_META[habit?.color ?? 'emerald'];
                        const count = habitType !== 'comment' ? (getEffectiveCount(entry) ?? 0) : 0;
                        const smallTone =
                          habitType === 'small_counter' ? getSmallCounterTone(count) : null;
                        const largeTone =
                          habitType === 'large_counter'
                            ? getLargeCounterTone(count, maxCountByHabitId.get(entry.habitId) ?? 1)
                            : null;
                        const counterTone = smallTone ?? largeTone;

                        const statusText =
                          habitType === 'small_counter'
                            ? count === 0
                              ? '0 (Erfolg)'
                              : `${count}× Fail`
                            : habitType === 'large_counter'
                              ? count === 0
                                ? '0 (Erfolg)'
                                : `${formatGermanNumber(count)} (Fail)`
                              : entry.status === 'success'
                                ? 'Erledigt'
                                : entry.status === 'super_fail'
                                  ? 'Super-Fail'
                                  : 'Nicht erfolgreich';

                        return (
                          <li key={entry.habitId} className="text-xs">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={cn(
                                  'h-2 w-2 shrink-0',
                                  habitType !== 'comment'
                                    ? count === 0
                                      ? cn('rounded-full', colorMeta.swatch)
                                      : cn('rounded-[2px]', counterTone?.dotClass)
                                    : entry.status === 'success'
                                      ? cn('rounded-full', colorMeta.swatch)
                                      : entry.status === 'super_fail'
                                        ? cn(
                                            'rotate-45 rounded-[1px] ring-[1.5px] ring-red-600 dark:ring-red-400',
                                            colorMeta.swatch,
                                          )
                                        : cn(
                                            'rounded-full border-[1.5px] bg-background',
                                            colorMeta.dotBorder,
                                          ),
                                )}
                              />
                              <span className="font-medium">{habit?.name ?? 'Habit'}</span>
                              <span
                                className={cn(
                                  habitType !== 'comment'
                                    ? count === 0
                                      ? 'font-medium text-emerald-600 dark:text-emerald-400'
                                      : cn('font-semibold', counterTone?.textClass)
                                    : entry.status === 'super_fail'
                                      ? 'font-semibold text-red-600 dark:text-red-400'
                                      : 'text-muted-foreground',
                                )}
                              >
                                · {statusText}
                              </span>
                              {habitType === 'small_counter' && count > 0 && smallTone ? (
                                <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                                  {Array.from({ length: Math.min(count, 4) }).map((_, idx) => (
                                    <span
                                      key={idx}
                                      className={cn('h-1.5 w-1.5 rounded-full', smallTone.dotClass)}
                                    />
                                  ))}
                                  {count > 4 ? (
                                    <span className={cn('text-[10px]', smallTone.textClass)}>+</span>
                                  ) : null}
                                </span>
                              ) : null}
                            </div>
                            {entry.note ? (
                              <p className="pl-3.5 text-[11px] text-muted-foreground line-clamp-1">
                                „{entry.note}“
                              </p>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export function HistoryPage() {
  const navigate = useNavigate();
  const todayKey = useTodayKey();
  const currentYear = Math.max(MIN_TRACKING_YEAR, Number(todayKey.slice(0, 4)));

  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [highlightedHabitId, setHighlightedHabitId] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useYearCalendar(selectedYear);

  const habits = useMemo(() => data?.habits ?? [], [data]);
  const rawEntriesByDate = useMemo(() => data?.entriesByDate ?? {}, [data]);

  const entriesByDate = useMemo(
    () =>
      expandImplicitCounterEntries(
        habits,
        rawEntriesByDate,
        `${selectedYear}-01-01`,
        `${selectedYear}-12-31`,
        todayKey,
        formatLocalDateKeyFromMs,
      ),
    [habits, rawEntriesByDate, selectedYear, todayKey],
  );

  const streakYears = useMemo(
    () =>
      Array.from(
        { length: selectedYear - MIN_TRACKING_YEAR + 1 },
        (_, idx) => MIN_TRACKING_YEAR + idx,
      ),
    [selectedYear],
  );
  const mergedCalendars = useMergedCalendars(streakYears);

  // Streaks span all years up to the selected one so they don't reset on Jan 1.
  const streakEntriesByDate = useMemo(() => {
    if (!mergedCalendars.isComplete) {
      return entriesByDate;
    }
    return expandImplicitCounterEntries(
      mergedCalendars.habits,
      mergedCalendars.entriesByDate,
      MIN_TRACKING_DATE,
      `${selectedYear}-12-31`,
      todayKey,
      formatLocalDateKeyFromMs,
    );
  }, [mergedCalendars, entriesByDate, selectedYear, todayKey]);

  const habitById = useMemo(() => {
    const map = new Map<string, HabitDto>();
    for (const habit of habits) {
      map.set(habit.id, habit);
    }
    return map;
  }, [habits]);

  const activeHabitIds = useMemo(
    () => new Set(habits.filter((h) => h.archivedAt === null).map((h) => h.id)),
    [habits],
  );

  const maxCountByHabitId = useMemo(() => {
    const map = new Map<string, number>();
    for (const entries of Object.values(entriesByDate)) {
      for (const entry of entries) {
        const count = getEffectiveCount(entry);
        if (count !== null && count > (map.get(entry.habitId) ?? 0)) {
          map.set(entry.habitId, count);
        }
      }
    }
    return map;
  }, [entriesByDate]);

  const highlightedHabit = useMemo(
    () => (highlightedHabitId ? habitById.get(highlightedHabitId) ?? null : null),
    [highlightedHabitId, habitById],
  );

  const hasCommentHabit = useMemo(
    () => habits.some((h) => h.habitType === 'comment'),
    [habits],
  );
  const hasSmallCounterHabit = useMemo(
    () => habits.some((h) => h.habitType === 'small_counter'),
    [habits],
  );
  const hasLargeCounterHabit = useMemo(
    () => habits.some((h) => h.habitType === 'large_counter'),
    [habits],
  );

  const yearStats = useMemo(
    () => calculateYearDayStats(selectedYear, todayKey, entriesByDate, activeHabitIds),
    [selectedYear, todayKey, entriesByDate, activeHabitIds],
  );

  const referenceDate =
    selectedYear === currentYear ? todayKey : `${selectedYear}-12-31`;

  const visibleMonthIndices = useMemo(() => {
    const allDesc = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0];
    const filtered = allDesc.filter((monthIdx) => {
      const monthStart = `${selectedYear}-${String(monthIdx + 1).padStart(2, '0')}-01`;
      return monthStart <= todayKey;
    });
    return filtered.length > 0 ? filtered : allDesc;
  }, [selectedYear, todayKey]);

  const selectedDayEntries = selectedDay ? (entriesByDate[selectedDay] ?? []) : [];

  function handleEditDay(date: string) {
    void navigate({
      to: '/',
      search: date === todayKey ? {} : { date },
    });
  }

  return (
    <TooltipProvider delayDuration={120}>
      <div className="space-y-6">
        <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-primary">Tagesbasierte Jahresübersicht</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              Jahreskalender & Statistik
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Vorheriges Jahr"
              disabled={selectedYear <= 2026}
              onClick={() => setSelectedYear((y) => Math.max(2026, y - 1))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="min-w-[4rem] text-center text-base font-bold tabular-nums">
              {selectedYear}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Nächstes Jahr"
              disabled={selectedYear >= currentYear}
              onClick={() => setSelectedYear((y) => Math.min(currentYear, y + 1))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </section>

        {isLoading ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[0, 1, 2, 3].map((item) => (
                <div key={item} className="h-24 animate-pulse rounded-xl border bg-card/60" />
              ))}
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((item) => (
                <div key={item} className="h-64 animate-pulse rounded-xl border bg-card/60" />
              ))}
            </div>
          </div>
        ) : isError ? (
          <EmptyState
            icon={BarChart3}
            title="Statistiken nicht verfügbar"
            description="Dein Jahreskalender konnte gerade nicht geladen werden."
            action={
              <Button variant="outline" onClick={() => refetch()}>
                Erneut versuchen
              </Button>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Card className="p-4">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CalendarDays className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  Erfasste Tage
                </div>
                <p className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums">
                  {yearStats.trackedDays}{' '}
                  <span className="text-sm font-normal text-muted-foreground">
                    / {yearStats.elapsedDays}
                  </span>
                </p>
              </Card>

              <Card className="border-amber-500/30 bg-amber-500/[0.04] p-4">
                <div className="flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-300">
                  <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Nicht erfasst
                </div>
                <p className="mt-1.5 text-2xl font-bold tracking-tight text-amber-700 tabular-nums dark:text-amber-300">
                  {yearStats.untrackedDays}{' '}
                  <span className="text-sm font-normal">
                    {yearStats.untrackedDays === 1 ? 'Tag' : 'Tage'}
                  </span>
                </p>
              </Card>

              <Card className="p-4">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                  Erledigte Einträge
                </div>
                <p className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums">
                  {yearStats.successEntries}{' '}
                  <span className="text-sm font-normal text-muted-foreground">
                    ({yearStats.successRate} %)
                  </span>
                </p>
                {yearStats.superFailEntries > 0 ? (
                  <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                    {yearStats.superFailEntries} Super-Fail
                    {yearStats.superFailEntries === 1 ? '' : 's'}
                  </p>
                ) : null}
              </Card>

              <Card className="p-4">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Sparkles className="h-3.5 w-3.5 text-sky-500" aria-hidden="true" />
                  Alle Habits erledigt
                </div>
                <p className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums">
                  {yearStats.allCompletedDays}{' '}
                  <span className="text-sm font-normal text-muted-foreground">
                    {yearStats.allCompletedDays === 1 ? 'Tag' : 'Tage'}
                  </span>
                </p>
              </Card>
            </div>

            <WinningStreaksPanel
              year={selectedYear}
              habits={habits}
              entriesByDate={streakEntriesByDate}
              referenceDate={referenceDate}
              selectedHabitId={highlightedHabitId}
              onSelectHabit={setHighlightedHabitId}
              onSelectDay={setSelectedDay}
            />

            <div className="space-y-3">
              {highlightedHabit && highlightedHabit.habitType !== 'comment' ? (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="h-3 w-3 rounded border border-emerald-500/50 bg-emerald-500/15"
                      aria-hidden="true"
                    />
                    0 = Erfolg
                  </span>
                  {highlightedHabit.habitType === 'small_counter' ? (
                    <span className="inline-flex items-center gap-1.5">
                      {[1, 2, 3, 4].map((lvl) => (
                        <span
                          key={lvl}
                          className={cn(
                            'inline-flex h-4 min-w-[16px] items-center justify-center rounded border px-1 text-[9px] font-bold',
                            getSmallCounterTone(lvl).cellClass,
                            getSmallCounterTone(lvl).textClass,
                          )}
                        >
                          {lvl === 4 ? '4+' : lvl}
                        </span>
                      ))}
                      <span>Zähler-Intensität (Fail)</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5">
                      {[1, 2, 3, 4].map((lvl) => (
                        <span
                          key={lvl}
                          className={cn(
                            'h-3 w-3 rounded border',
                            getLargeCounterTone(lvl, 4).cellClass,
                          )}
                          aria-hidden="true"
                        />
                      ))}
                      <span>Niedrig → Hoch (Fail &gt; 0)</span>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-sm border border-dashed border-amber-500/80 bg-amber-500/15"
                      aria-hidden="true"
                    />
                    Keine Habits erfasst
                  </span>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                    Ausgefüllter Punkt = Erledigt (oder 0)
                  </span>
                  {hasCommentHabit || habits.length === 0 ? (
                    <>
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="h-2 w-2 rounded-full border-[1.5px] border-emerald-500 bg-background"
                          aria-hidden="true"
                        />
                        Hohler Ring = Nicht erfolgreich
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="h-2 w-2 rotate-45 rounded-[1px] bg-emerald-500 ring-[1.5px] ring-red-600 dark:ring-red-400"
                          aria-hidden="true"
                        />
                        Raute mit rotem Ring = Super-Fail
                      </span>
                    </>
                  ) : null}
                  {hasSmallCounterHabit ? (
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="inline-flex h-3.5 min-w-[14px] items-center justify-center rounded bg-rose-500 px-[3px] text-[9px] font-bold text-white"
                        aria-hidden="true"
                      >
                        2
                      </span>
                      Kleiner Zähler (&gt; 0)
                    </span>
                  ) : null}
                  {hasLargeCounterHabit ? (
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="inline-block h-2 w-2 rounded-[2px] bg-rose-500"
                        aria-hidden="true"
                      />
                      Großer Zähler (&gt; 0)
                    </span>
                  ) : null}
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-sm border border-dashed border-amber-500/80 bg-amber-500/15"
                      aria-hidden="true"
                    />
                    Keine Habits erfasst
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {visibleMonthIndices.map((monthIndex0) => (
                  <MonthCalendarCard
                    key={monthIndex0}
                    year={selectedYear}
                    monthIndex0={monthIndex0}
                    todayKey={todayKey}
                    habits={habits}
                    habitById={habitById}
                    maxCountByHabitId={maxCountByHabitId}
                    entriesByDate={entriesByDate}
                    highlightedHabitId={highlightedHabitId}
                    onSelectDay={setSelectedDay}
                  />
                ))}
              </div>
            </div>
          </>
        )}

        <DayDetailDialog
          date={selectedDay}
          onOpenChange={(open) => {
            if (!open) {
              setSelectedDay(null);
            }
          }}
          habits={habits}
          entries={selectedDayEntries}
          onEditDay={handleEditDay}
        />
      </div>
    </TooltipProvider>
  );
}
