import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { MIN_TRACKING_DATE, type TrackedDateSummaryDto } from '@shared/schemas';
import {
  buildDateRange,
  buildMonthDateKeys,
  clampTrackingDate,
  getMonthWeekdayOffsetMondayFirst,
  shiftDateKey,
} from '@shared/stats';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

const WEEKDAYS_SHORT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'] as const;
const WEEKDAYS_MON_FIRST = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'] as const;
const MONTHS_SHORT = [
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
const MONTHS_FULL = [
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

interface DayNavigatorProps {
  selectedDate: string;
  todayKey: string;
  minDate?: string;
  countsByDate: Record<string, TrackedDateSummaryDto>;
  onSelectDate: (date: string) => void;
}

function formatGermanShortDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1);
  return new Intl.DateTimeFormat('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

function getWeekdayShortIndexSundayFirst(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1)).getUTCDay();
}

export function DayNavigator({
  selectedDate,
  todayKey,
  minDate = MIN_TRACKING_DATE,
  countsByDate,
  onSelectDate,
}: DayNavigatorProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(() => Number(selectedDate.slice(0, 4)));
  const [pickerMonth0, setPickerMonth0] = useState(() => Number(selectedDate.slice(5, 7)) - 1);
  const activePillRef = useRef<HTMLButtonElement | null>(null);

  const effectiveMinDate = minDate > todayKey ? todayKey : minDate;
  const selectedYear = Number(selectedDate.slice(0, 4));
  const minYear = Number(effectiveMinDate.slice(0, 4));
  const minMonth0 = Number(effectiveMinDate.slice(5, 7)) - 1;
  const maxYear = Number(todayKey.slice(0, 4));
  const maxMonth0 = Number(todayKey.slice(5, 7)) - 1;

  const stripDates = useMemo(() => {
    const yearStart = `${selectedYear}-01-01`;
    const yearEnd = `${selectedYear}-12-31`;
    const from = yearStart < effectiveMinDate ? effectiveMinDate : yearStart;
    const to = yearEnd > todayKey ? todayKey : yearEnd;
    return buildDateRange(from, to);
  }, [selectedYear, effectiveMinDate, todayKey]);

  useEffect(() => {
    activePillRef.current?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [selectedDate]);

  function openDatePicker() {
    setPickerYear(Number(selectedDate.slice(0, 4)));
    setPickerMonth0(Number(selectedDate.slice(5, 7)) - 1);
    setPickerOpen(true);
  }

  function stepPickerMonth(delta: number) {
    const totalMonths = pickerYear * 12 + pickerMonth0 + delta;
    const nextYear = Math.floor(totalMonths / 12);
    const nextMonth0 = ((totalMonths % 12) + 12) % 12;
    const minTotal = minYear * 12 + minMonth0;
    const maxTotal = maxYear * 12 + maxMonth0;
    if (nextYear * 12 + nextMonth0 < minTotal || nextYear * 12 + nextMonth0 > maxTotal) {
      return;
    }
    setPickerYear(nextYear);
    setPickerMonth0(nextMonth0);
  }

  const canGoPrevDay = selectedDate > effectiveMinDate;
  const canGoNextDay = selectedDate < todayKey;

  const pickerTotal = pickerYear * 12 + pickerMonth0;
  const canPrevPickerMonth = pickerTotal > minYear * 12 + minMonth0;
  const canNextPickerMonth = pickerTotal < maxYear * 12 + maxMonth0;

  const pickerMonthDays = useMemo(
    () => buildMonthDateKeys(pickerYear, pickerMonth0),
    [pickerYear, pickerMonth0],
  );
  const pickerMonthOffset = useMemo(
    () => getMonthWeekdayOffsetMondayFirst(pickerYear, pickerMonth0),
    [pickerYear, pickerMonth0],
  );

  return (
    <Card className="p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Vorheriger Tag"
            disabled={!canGoPrevDay}
            onClick={() =>
              onSelectDate(
                clampTrackingDate(shiftDateKey(selectedDate, -1), todayKey, effectiveMinDate),
              )
            }
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={openDatePicker}
            aria-label="Datum im Kalender wählen"
            className="gap-2 font-medium"
          >
            <CalendarIcon className="h-4 w-4 text-primary" />
            <span>{formatGermanShortDate(selectedDate)}</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Nächster Tag"
            disabled={!canGoNextDay}
            onClick={() =>
              onSelectDate(
                clampTrackingDate(shiftDateKey(selectedDate, 1), todayKey, effectiveMinDate),
              )
            }
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex items-center gap-2">
          {selectedDate !== todayKey ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onSelectDate(todayKey)}
            >
              Heute
            </Button>
          ) : null}
        </div>
      </div>

      <div
        className="mt-3 flex gap-1.5 overflow-x-auto pb-2 pt-0.5"
        role="listbox"
        aria-label="Tage auswählen"
      >
        {stripDates.map((dateKey) => {
          const isSelected = dateKey === selectedDate;
          const isToday = dateKey === todayKey;
          const summary = countsByDate[dateKey];
          const isTracked = Boolean(summary && summary.total > 0);
          const dayNum = Number(dateKey.slice(8, 10));
          const monthIdx = Number(dateKey.slice(5, 7)) - 1;
          const weekdayLabel = WEEKDAYS_SHORT[getWeekdayShortIndexSundayFirst(dateKey)] ?? '';
          const showMonthBadge = dayNum === 1 || isSelected;

          return (
            <button
              key={dateKey}
              ref={isSelected ? activePillRef : undefined}
              type="button"
              role="option"
              aria-selected={isSelected}
              aria-label={`${formatGermanShortDate(dateKey)} – ${
                isTracked
                  ? `${summary?.success ?? 0} erledigt, ${summary?.missed ?? 0} nicht erfolgreich`
                  : 'keine Habits erfasst'
              }`}
              onClick={() => onSelectDate(dateKey)}
              className={cn(
                'flex w-12 shrink-0 flex-col items-center justify-between rounded-xl border px-1.5 py-2 text-xs transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isSelected
                  ? 'border-primary bg-primary text-primary-foreground shadow-sm ring-2 ring-primary/25'
                  : isTracked
                    ? 'border-border bg-card hover:bg-accent/70'
                    : 'border-dashed border-amber-500/70 bg-amber-500/[0.07] hover:bg-amber-500/15',
              )}
            >
              <span
                className={cn(
                  'text-[10px] font-medium uppercase',
                  isSelected ? 'text-primary-foreground/90' : 'text-muted-foreground',
                )}
              >
                {showMonthBadge ? MONTHS_SHORT[monthIdx] : weekdayLabel}
              </span>

              <span className="my-0.5 text-sm font-bold leading-none tabular-nums">
                {dayNum}
              </span>

              <span className="flex h-2 items-center justify-center gap-0.5">
                {isTracked ? (
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      isSelected
                        ? 'bg-primary-foreground'
                        : summary && summary.success > 0
                          ? 'bg-emerald-500'
                          : 'bg-rose-500',
                    )}
                  />
                ) : (
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      isSelected ? 'bg-amber-200' : 'bg-amber-500',
                    )}
                  />
                )}
                {isToday && !isSelected ? (
                  <span className="text-[9px] font-semibold text-primary">•</span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-1.5 flex flex-wrap items-center gap-4 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
          Habits erfasst
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-sm border border-dashed border-amber-500/80 bg-amber-500/15"
            aria-hidden="true"
          />
          Keine Habits erfasst
        </span>
      </div>

      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Datum auswählen</DialogTitle>
            <DialogDescription>
              Tage ab 01.01.2026 bis heute. Gestrichelt markierte Tage haben noch keine Einträge.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Vorheriger Monat"
                disabled={!canPrevPickerMonth}
                onClick={() => stepPickerMonth(-1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-sm font-semibold">
                {MONTHS_FULL[pickerMonth0]} {pickerYear}
              </span>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Nächster Monat"
                disabled={!canNextPickerMonth}
                onClick={() => stepPickerMonth(1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-muted-foreground">
              {WEEKDAYS_MON_FIRST.map((day) => (
                <div key={day} className="py-1">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: pickerMonthOffset }).map((_, idx) => (
                <div key={`empty-${idx}`} aria-hidden="true" />
              ))}
              {pickerMonthDays.map((dateKey) => {
                const isDisabled = dateKey < effectiveMinDate || dateKey > todayKey;
                const isSelected = dateKey === selectedDate;
                const summary = countsByDate[dateKey];
                const isTracked = Boolean(summary && summary.total > 0);
                const dayNum = Number(dateKey.slice(8, 10));

                return (
                  <button
                    key={dateKey}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => {
                      onSelectDate(dateKey);
                      setPickerOpen(false);
                    }}
                    className={cn(
                      'flex h-10 flex-col items-center justify-center rounded-lg border text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      isDisabled
                        ? 'cursor-not-allowed border-transparent text-muted-foreground/35'
                        : isSelected
                          ? 'border-primary bg-primary text-primary-foreground'
                          : isTracked
                            ? 'border-border bg-card hover:bg-accent'
                            : 'border-dashed border-amber-500/75 bg-amber-500/[0.08] hover:bg-amber-500/15',
                    )}
                  >
                    <span className="tabular-nums">{dayNum}</span>
                    {!isDisabled ? (
                      <span
                        className={cn(
                          'mt-0.5 h-1.5 w-1.5 rounded-full',
                          isSelected
                            ? 'bg-primary-foreground'
                            : isTracked
                              ? summary && summary.success > 0
                                ? 'bg-emerald-500'
                                : 'bg-rose-500'
                              : 'bg-amber-500',
                        )}
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
