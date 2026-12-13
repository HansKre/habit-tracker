import { useMemo, useState } from 'react';
import { BarChart3, CheckCircle2, Flame, Sigma, TrendingUp, Trophy } from 'lucide-react';
import type { CalendarEntryDto, HabitDto } from '@shared/schemas';
import {
  calculateHabitCounterSummary,
  calculateHabitWinningStreaks,
  type HabitCounterSummaryDto,
  type HabitWinningStreaksDto,
} from '@shared/stats';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  formatCompactCount,
  formatGermanNumber,
  getLargeCounterTone,
  getSmallCounterTone,
  HABIT_COLOR_META,
  HABIT_TYPE_META,
  HabitIconGlyph,
} from '@/lib/habit-meta';
import { cn } from '@/lib/utils';

const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mär',
  'Apr',
  'Mai',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Okt',
  'Nov',
  'Dez',
] as const;

interface WinningStreaksPanelProps {
  year: number;
  habits: HabitDto[];
  entriesByDate: Record<string, CalendarEntryDto[]>;
  referenceDate: string;
  selectedHabitId: string | null;
  onSelectHabit: (habitId: string | null) => void;
  onSelectDay: (dateKey: string) => void;
}

function formatShortGermanDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1);
  return new Intl.DateTimeFormat('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

function formatCompactGermanDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1);
  return new Intl.DateTimeFormat('de-DE', {
    day: '2-digit',
    month: '2-digit',
  }).format(date);
}

export function WinningStreaksPanel({
  year,
  habits,
  entriesByDate,
  referenceDate,
  selectedHabitId,
  onSelectHabit,
  onSelectDay,
}: WinningStreaksPanelProps) {
  const [sortBy, setSortBy] = useState<'longest' | 'newest'>('longest');
  const [failSortBy, setFailSortBy] = useState<'highest' | 'newest'>('highest');

  const streakByHabitId = useMemo(() => {
    const map = new Map<string, HabitWinningStreaksDto>();
    for (const habit of habits) {
      map.set(habit.id, calculateHabitWinningStreaks(habit.id, entriesByDate, referenceDate));
    }
    return map;
  }, [habits, entriesByDate, referenceDate]);

  const counterSummaryByHabitId = useMemo(() => {
    const map = new Map<string, HabitCounterSummaryDto>();
    for (const habit of habits) {
      if (habit.habitType !== 'comment') {
        map.set(
          habit.id,
          calculateHabitCounterSummary(habit.id, year, entriesByDate, referenceDate),
        );
      }
    }
    return map;
  }, [habits, year, entriesByDate, referenceDate]);

  const hasCounterHabits = useMemo(
    () => habits.some((h) => h.habitType !== 'comment'),
    [habits],
  );

  const maxLongestOverall = useMemo(() => {
    let max = 0;
    for (const summary of streakByHabitId.values()) {
      if (summary.longestStreak > max) {
        max = summary.longestStreak;
      }
    }
    return Math.max(1, max);
  }, [streakByHabitId]);

  const selectedHabit = useMemo(
    () => (selectedHabitId ? habits.find((h) => h.id === selectedHabitId) ?? null : null),
    [habits, selectedHabitId],
  );

  const selectedStats = selectedHabit ? streakByHabitId.get(selectedHabit.id) ?? null : null;
  const selectedCounterSummary = selectedHabit
    ? counterSummaryByHabitId.get(selectedHabit.id) ?? null
    : null;

  const sortedFailEntries = useMemo(() => {
    if (!selectedCounterSummary) {
      return [];
    }
    const list = [...selectedCounterSummary.failEntries];
    if (failSortBy === 'highest') {
      list.sort((a, b) => b.count - a.count || b.date.localeCompare(a.date));
    } else {
      list.sort((a, b) => b.date.localeCompare(a.date));
    }
    return list.slice(0, 12);
  }, [selectedCounterSummary, failSortBy]);

  const sortedStreaks = useMemo(() => {
    if (!selectedStats) {
      return [];
    }
    const list = [...selectedStats.streaks];
    if (sortBy === 'longest') {
      list.sort((a, b) => b.length - a.length || b.endDate.localeCompare(a.endDate));
    } else {
      list.sort((a, b) => b.endDate.localeCompare(a.endDate));
    }
    return list;
  }, [selectedStats, sortBy]);

  return (
    <Card className="p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-500" aria-hidden="true" />
            <h2 className="text-base font-semibold tracking-tight">Winning Streaks</h2>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Klicke auf einen Habit für visuelle &amp; tabellarische Erfolgsserien.
          </p>
        </div>

        {selectedHabit ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onSelectHabit(null)}
            className="h-8 text-xs"
          >
            Übersicht (Alle)
          </Button>
        ) : null}
      </div>

      {habits.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">
          Noch keine Habits angelegt. Lege auf der Tage-Seite deinen ersten Habit an.
        </p>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap gap-2">
            {habits.map((habit) => {
              const colorMeta = HABIT_COLOR_META[habit.color];
              const summary = streakByHabitId.get(habit.id);
              const isSelected = selectedHabitId === habit.id;
              return (
                <button
                  key={habit.id}
                  type="button"
                  onClick={() => onSelectHabit(isSelected ? null : habit.id)}
                  aria-pressed={isSelected}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium transition-all',
                    isSelected
                      ? 'border-primary bg-primary/10 text-foreground ring-2 ring-primary/25'
                      : selectedHabitId !== null
                        ? 'border-border bg-card opacity-55 hover:opacity-100'
                        : 'border-border bg-card hover:bg-accent',
                  )}
                >
                  <span className={cn('h-2.5 w-2.5 rounded-full', colorMeta.swatch)} />
                  <HabitIconGlyph
                    icon={habit.icon}
                    className={cn('h-3.5 w-3.5', colorMeta.iconText)}
                  />
                  <span>{habit.name}</span>
                  {summary && summary.longestStreak > 0 ? (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground tabular-nums">
                      {summary.currentStreak > 0 ? (
                        <>
                          <Flame className="h-2.5 w-2.5 text-amber-500" aria-hidden="true" />
                          {summary.currentStreak}
                        </>
                      ) : (
                        <>
                          <Trophy className="h-2.5 w-2.5 text-primary" aria-hidden="true" />
                          {summary.longestStreak}
                        </>
                      )}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {!selectedHabit || !selectedStats ? (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="py-2 pr-3 font-medium">Habit</th>
                    <th className="px-3 py-2 text-right font-medium">Aktuell</th>
                    <th className="px-3 py-2 text-right font-medium">Rekord</th>
                    <th className="px-3 py-2 text-right font-medium">Erfolgstage</th>
                    {hasCounterHabits ? (
                      <th className="px-3 py-2 text-right font-medium">Zähler ({year})</th>
                    ) : null}
                    <th className="hidden py-2 pl-3 font-medium sm:table-cell sm:w-44">
                      Rekord-Balken
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {habits.map((habit) => {
                    const colorMeta = HABIT_COLOR_META[habit.color];
                    const summary = streakByHabitId.get(habit.id);
                    const counterSummary = counterSummaryByHabitId.get(habit.id);
                    const longest = summary?.longestStreak ?? 0;
                    const current = summary?.currentStreak ?? 0;
                    const total = summary?.totalSuccessDays ?? 0;
                    const widthPct =
                      longest > 0 ? Math.max(8, Math.round((longest / maxLongestOverall) * 100)) : 0;

                    return (
                      <tr
                        key={habit.id}
                        onClick={() => onSelectHabit(habit.id)}
                        className="cursor-pointer transition-colors hover:bg-muted/50"
                      >
                        <td className="py-2.5 pr-3">
                          <div className="flex items-center gap-2">
                            <span
                              className={cn(
                                'flex h-6 w-6 shrink-0 items-center justify-center rounded-md',
                                colorMeta.iconBg,
                                colorMeta.iconText,
                              )}
                            >
                              <HabitIconGlyph icon={habit.icon} className="h-3.5 w-3.5" />
                            </span>
                            <span className="font-medium">{habit.name}</span>
                            {habit.habitType !== 'comment' ? (
                              <span className="hidden rounded-full bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground sm:inline">
                                {HABIT_TYPE_META[habit.habitType].shortLabel}
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                          {current > 0 ? (
                            <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                              <Flame className="h-3 w-3" aria-hidden="true" />
                              {current} {current === 1 ? 'Tag' : 'Tage'}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">0 Tage</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                          {longest} {longest === 1 ? 'Tag' : 'Tage'}
                        </td>
                        <td className="px-3 py-2.5 text-right text-muted-foreground tabular-nums">
                          {total}
                        </td>
                        {hasCounterHabits ? (
                          <td className="px-3 py-2.5 text-right text-muted-foreground tabular-nums">
                            {counterSummary ? (
                              <span>
                                Σ {formatGermanNumber(counterSummary.totalCount)} · Max{' '}
                                {formatGermanNumber(counterSummary.maxCount)}
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                        ) : null}
                        <td className="hidden py-2.5 pl-3 sm:table-cell">
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                            {widthPct > 0 ? (
                              <div
                                className={cn('h-full rounded-full', colorMeta.swatch)}
                                style={{ width: `${widthPct}%` }}
                              />
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="mt-4 space-y-4 border-t pt-4">
              {selectedCounterSummary ? (
                <div className="space-y-3 rounded-xl border bg-muted/15 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="h-4 w-4 text-primary" aria-hidden="true" />
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Zähler-Auswertung ({year}) · {HABIT_TYPE_META[selectedHabit.habitType].label}
                      </h3>
                    </div>
                    <span className="text-[11px] text-muted-foreground tabular-nums">
                      {selectedCounterSummary.trackedDays} erfasste Tage
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    <div className="rounded-xl border bg-background/70 p-2.5">
                      <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                        <Sigma className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                        Gesamt ({year})
                      </div>
                      <p className="mt-1 text-base font-bold tabular-nums">
                        {formatGermanNumber(selectedCounterSummary.totalCount)}
                      </p>
                    </div>

                    <div className="rounded-xl border bg-background/70 p-2.5">
                      <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                        <TrendingUp className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
                        Ø pro Fail-Tag
                      </div>
                      <p className="mt-1 text-base font-bold tabular-nums">
                        {formatGermanNumber(selectedCounterSummary.avgOnFailDays)}
                      </p>
                      <p className="text-[10px] text-muted-foreground tabular-nums">
                        Ø alle Tage: {formatGermanNumber(selectedCounterSummary.avgPerTrackedDay)}
                      </p>
                    </div>

                    <div className="rounded-xl border bg-background/70 p-2.5">
                      <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                        <Flame className="h-3.5 w-3.5 text-red-500" aria-hidden="true" />
                        Höchstwert
                      </div>
                      {selectedCounterSummary.maxCountDate ? (
                        <button
                          type="button"
                          onClick={() => onSelectDay(selectedCounterSummary.maxCountDate!)}
                          className="mt-1 text-left transition-colors hover:text-primary"
                        >
                          <span className="block text-base font-bold tabular-nums">
                            {formatGermanNumber(selectedCounterSummary.maxCount)}
                          </span>
                          <span className="block text-[10px] text-muted-foreground tabular-nums">
                            am {formatCompactGermanDate(selectedCounterSummary.maxCountDate)}
                          </span>
                        </button>
                      ) : (
                        <p className="mt-1 text-base font-bold tabular-nums">0</p>
                      )}
                    </div>

                    <div className="rounded-xl border bg-background/70 p-2.5">
                      <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                        Erfolgsquote (0)
                      </div>
                      <p className="mt-1 text-base font-bold tabular-nums">
                        {selectedCounterSummary.trackedDays > 0
                          ? `${Math.round(
                              (selectedCounterSummary.zeroDays / selectedCounterSummary.trackedDays) *
                                100,
                            )} %`
                          : '0 %'}
                      </p>
                      <p className="text-[10px] text-muted-foreground tabular-nums">
                        {selectedCounterSummary.zeroDays} / {selectedCounterSummary.trackedDays} Tage
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                    <div className="rounded-xl border bg-background/70 p-3">
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Monatsverlauf ({year})
                      </p>
                      {(() => {
                        const maxMonthly = Math.max(
                          1,
                          ...selectedCounterSummary.monthly.map((m) => m.total),
                        );
                        return (
                          <div className="grid grid-cols-12 items-end gap-1.5 pt-2">
                            {selectedCounterSummary.monthly.map((m) => {
                              const monthStart = `${year}-${String(m.monthIndex0 + 1).padStart(2, '0')}-01`;
                              const isFuture = monthStart > referenceDate;
                              const heightPct =
                                m.total > 0 ? Math.max(12, Math.round((m.total / maxMonthly) * 100)) : 0;
                              const title = `${SHORT_MONTH_NAMES[m.monthIndex0]} ${year}: Summe ${formatGermanNumber(
                                m.total,
                              )} · ${m.failDays} Fail-Tage · ${m.zeroDays} Erfolgstage · Max ${formatGermanNumber(
                                m.max,
                              )}`;

                              return (
                                <div
                                  key={m.monthIndex0}
                                  title={title}
                                  className={cn(
                                    'flex flex-col items-center gap-1',
                                    isFuture && 'opacity-30',
                                  )}
                                >
                                  <span className="h-3.5 text-[9px] font-medium text-muted-foreground tabular-nums">
                                    {m.total > 0 ? formatCompactCount(m.total) : m.zeroDays > 0 ? '0' : ''}
                                  </span>
                                  <div className="flex h-20 w-full items-end justify-center rounded-md bg-muted/40 p-0.5">
                                    {m.total > 0 ? (
                                      <div
                                        className="w-full rounded-sm bg-rose-500/80 transition-all dark:bg-rose-500/75"
                                        style={{ height: `${heightPct}%` }}
                                      />
                                    ) : m.zeroDays > 0 ? (
                                      <div
                                        className="mb-1 h-2 w-2 rounded-full bg-emerald-500"
                                        aria-label="Kein Fail"
                                      />
                                    ) : null}
                                  </div>
                                  <span className="text-[10px] text-muted-foreground">
                                    {SHORT_MONTH_NAMES[m.monthIndex0]}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })()}
                    </div>

                    {selectedHabit.habitType === 'small_counter' ? (
                      <div className="rounded-xl border bg-background/70 p-3">
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Verteilung (0 / 1× / 2× / 3× / 4+×)
                        </p>
                        {(() => {
                          const totalTracked = Math.max(1, selectedCounterSummary.trackedDays);
                          const rows = [
                            {
                              label: '0 (Erfolg)',
                              count: selectedCounterSummary.smallBuckets.zero,
                              barClass: 'bg-emerald-500',
                            },
                            {
                              label: '1×',
                              count: selectedCounterSummary.smallBuckets.one,
                              barClass: getSmallCounterTone(1).dotClass,
                            },
                            {
                              label: '2×',
                              count: selectedCounterSummary.smallBuckets.two,
                              barClass: getSmallCounterTone(2).dotClass,
                            },
                            {
                              label: '3×',
                              count: selectedCounterSummary.smallBuckets.three,
                              barClass: getSmallCounterTone(3).dotClass,
                            },
                            {
                              label: '4+×',
                              count: selectedCounterSummary.smallBuckets.fourPlus,
                              barClass: getSmallCounterTone(4).dotClass,
                            },
                          ];

                          return (
                            <div className="space-y-2">
                              {rows.map((row) => {
                                const pct =
                                  selectedCounterSummary.trackedDays > 0
                                    ? Math.round((row.count / totalTracked) * 100)
                                    : 0;
                                return (
                                  <div key={row.label} className="space-y-1">
                                    <div className="flex items-center justify-between text-xs">
                                      <span className="font-medium">{row.label}</span>
                                      <span className="text-muted-foreground tabular-nums">
                                        {row.count} {row.count === 1 ? 'Tag' : 'Tage'} ({pct} %)
                                      </span>
                                    </div>
                                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                                      {row.count > 0 ? (
                                        <div
                                          className={cn('h-full rounded-full', row.barClass)}
                                          style={{ width: `${Math.max(4, pct)}%` }}
                                        />
                                      ) : null}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })()}
                      </div>
                    ) : (
                      <div className="rounded-xl border bg-background/70 p-3">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Tageswerte (&gt; 0)
                          </p>
                          {sortedFailEntries.length > 1 ? (
                            <div className="flex items-center gap-1 rounded-md border bg-muted/40 p-0.5">
                              <button
                                type="button"
                                onClick={() => setFailSortBy('highest')}
                                className={cn(
                                  'rounded px-1.5 py-0.5 text-[10px] font-medium',
                                  failSortBy === 'highest'
                                    ? 'bg-background text-foreground shadow-sm'
                                    : 'text-muted-foreground hover:text-foreground',
                                )}
                              >
                                Höchste
                              </button>
                              <button
                                type="button"
                                onClick={() => setFailSortBy('newest')}
                                className={cn(
                                  'rounded px-1.5 py-0.5 text-[10px] font-medium',
                                  failSortBy === 'newest'
                                    ? 'bg-background text-foreground shadow-sm'
                                    : 'text-muted-foreground hover:text-foreground',
                                )}
                              >
                                Neueste
                              </button>
                            </div>
                          ) : null}
                        </div>
                        {sortedFailEntries.length === 0 ? (
                          <p className="py-6 text-center text-xs text-muted-foreground">
                            Keine Werte über 0 in {year} erfasst.
                          </p>
                        ) : (
                          <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                            {sortedFailEntries.map((item) => {
                              const maxVal = Math.max(1, selectedCounterSummary.maxCount);
                              const widthPct = Math.max(8, Math.round((item.count / maxVal) * 100));
                              const tone = getLargeCounterTone(item.count, maxVal);
                              return (
                                <button
                                  key={item.date}
                                  type="button"
                                  onClick={() => onSelectDay(item.date)}
                                  className="block w-full rounded-md p-1 text-left transition-colors hover:bg-muted/60"
                                >
                                  <div className="mb-0.5 flex items-center justify-between text-xs tabular-nums">
                                    <span className="text-muted-foreground">
                                      {formatShortGermanDate(item.date)}
                                    </span>
                                    <span className={cn('font-semibold', tone.textClass)}>
                                      {formatGermanNumber(item.count)}
                                    </span>
                                  </div>
                                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                    <div
                                      className={cn('h-full rounded-full', tone.dotClass)}
                                      style={{ width: `${widthPct}%` }}
                                    />
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="grid flex-1 grid-cols-3 gap-2.5">
                  <div className="rounded-xl border bg-muted/35 p-2.5">
                    <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      <Flame className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                      Aktuelle Serie
                    </div>
                    <p className="mt-1 text-base font-bold tabular-nums">
                      {selectedStats.currentStreak}{' '}
                      <span className="text-xs font-normal text-muted-foreground">
                        {selectedStats.currentStreak === 1 ? 'Tag' : 'Tage'}
                      </span>
                    </p>
                  </div>

                  <div className="rounded-xl border bg-muted/35 p-2.5">
                    <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      <Trophy className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                      Längste Serie
                    </div>
                    <p className="mt-1 text-base font-bold tabular-nums">
                      {selectedStats.longestStreak}{' '}
                      <span className="text-xs font-normal text-muted-foreground">
                        {selectedStats.longestStreak === 1 ? 'Tag' : 'Tage'}
                      </span>
                    </p>
                  </div>

                  <div className="rounded-xl border bg-muted/35 p-2.5">
                    <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                      Erfolgstage
                    </div>
                    <p className="mt-1 text-base font-bold tabular-nums">
                      {selectedStats.totalSuccessDays}{' '}
                      <span className="text-xs font-normal text-muted-foreground">
                        · {selectedStats.streaks.length}{' '}
                        {selectedStats.streaks.length === 1 ? 'Serie' : 'Serien'}
                      </span>
                    </p>
                  </div>
                </div>

                {sortedStreaks.length > 1 ? (
                  <div className="flex items-center gap-1 rounded-lg border bg-muted/40 p-1">
                    <button
                      type="button"
                      onClick={() => setSortBy('longest')}
                      className={cn(
                        'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                        sortBy === 'longest'
                          ? 'bg-background text-foreground shadow-sm'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      Längste zuerst
                    </button>
                    <button
                      type="button"
                      onClick={() => setSortBy('newest')}
                      className={cn(
                        'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                        sortBy === 'newest'
                          ? 'bg-background text-foreground shadow-sm'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      Neueste zuerst
                    </button>
                  </div>
                ) : null}
              </div>

              {sortedStreaks.length === 0 ? (
                <p className="rounded-xl border border-dashed py-6 text-center text-sm text-muted-foreground">
                  Für diesen Habit wurden in diesem Zeitraum noch keine Erfolge erfasst.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <div className="space-y-2 rounded-xl border bg-muted/20 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Visuelle Ansicht
                    </p>
                    <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                      {sortedStreaks.map((streak) => {
                        const colorMeta = HABIT_COLOR_META[selectedHabit.color];
                        const maxLen = Math.max(1, selectedStats.longestStreak);
                        const barWidth = Math.max(8, Math.round((streak.length / maxLen) * 100));

                        return (
                          <button
                            key={`${streak.startDate}-${streak.endDate}`}
                            type="button"
                            onClick={() => onSelectDay(streak.endDate)}
                            className="group block w-full rounded-lg p-1 text-left transition-colors hover:bg-muted/60"
                          >
                            <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                              <span className="font-medium tabular-nums">
                                {streak.startDate === streak.endDate
                                  ? formatCompactGermanDate(streak.startDate)
                                  : `${formatCompactGermanDate(streak.startDate)} – ${formatCompactGermanDate(streak.endDate)}`}
                              </span>
                              <span className="inline-flex items-center gap-1 font-semibold tabular-nums">
                                {streak.isCurrent ? (
                                  <Flame className="h-3 w-3 text-amber-500" aria-label="Aktiv" />
                                ) : null}
                                {streak.isLongest ? (
                                  <Trophy className="h-3 w-3 text-primary" aria-label="Rekord" />
                                ) : null}
                                {streak.length} {streak.length === 1 ? 'Tag' : 'Tage'}
                              </span>
                            </div>
                            <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                              <div
                                className={cn(
                                  'h-full rounded-full transition-all group-hover:opacity-90',
                                  colorMeta.swatch,
                                )}
                                style={{ width: `${barWidth}%` }}
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-xl border bg-muted/20 p-3">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Tabellarische Ansicht
                    </p>
                    <div className="max-h-64 overflow-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b text-muted-foreground">
                            <th className="py-1.5 pr-2 font-medium">#</th>
                            <th className="px-2 py-1.5 font-medium">Zeitraum</th>
                            <th className="px-2 py-1.5 text-right font-medium">Dauer</th>
                            <th className="py-1.5 pl-2 text-right font-medium">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {sortedStreaks.map((streak, idx) => (
                            <tr
                              key={`${streak.startDate}-${streak.endDate}`}
                              onClick={() => onSelectDay(streak.endDate)}
                              className="cursor-pointer transition-colors hover:bg-muted/60"
                            >
                              <td className="py-2 pr-2 text-muted-foreground tabular-nums">
                                {idx + 1}
                              </td>
                              <td className="px-2 py-2 tabular-nums">
                                {streak.startDate === streak.endDate
                                  ? formatShortGermanDate(streak.startDate)
                                  : `${formatShortGermanDate(streak.startDate)} – ${formatShortGermanDate(streak.endDate)}`}
                              </td>
                              <td className="px-2 py-2 text-right font-semibold tabular-nums">
                                {streak.length} {streak.length === 1 ? 'Tag' : 'Tage'}
                              </td>
                              <td className="py-2 pl-2 text-right">
                                <div className="inline-flex flex-wrap justify-end gap-1">
                                  {streak.isCurrent ? (
                                    <Badge variant="success" className="px-1.5 py-0 text-[10px]">
                                      Aktiv
                                    </Badge>
                                  ) : null}
                                  {streak.isLongest ? (
                                    <Badge variant="default" className="px-1.5 py-0 text-[10px]">
                                      Rekord
                                    </Badge>
                                  ) : null}
                                  {!streak.isCurrent && !streak.isLongest ? (
                                    <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
                                      Beendet
                                    </Badge>
                                  ) : null}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </Card>
  );
}
