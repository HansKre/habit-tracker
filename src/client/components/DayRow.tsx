import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';
import { Check, MessageSquarePlus, MessageSquareText, OctagonAlert, X } from 'lucide-react';
import type { DayFeedItemDto, EntryStatus, HabitDto } from '@shared/schemas';
import { getEffectiveCount } from '@shared/stats';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  formatGermanNumber,
  getSmallCounterTone,
  HABIT_COLOR_META,
  HabitIconGlyph,
} from '@/lib/habit-meta';
import { cn } from '@/lib/utils';

interface DayRowProps {
  day: DayFeedItemDto;
  habits: HabitDto[];
  todayKey: string;
  yesterdayKey: string;
  onSetStatus: (habitId: string, date: string, status: EntryStatus, note?: string | null) => void;
  onSaveNote: (habitId: string, date: string, status: EntryStatus, note: string | null) => void;
  onSetCounter: (habitId: string, date: string, count: number) => void;
  onResetEntry: (habitId: string, date: string) => void;
}

function formatGermanDayLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1);
  return new Intl.DateTimeFormat('de-DE', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

interface HabitDayTileProps {
  habit: HabitDto;
  date: string;
  entry: DayFeedItemDto['entries'][string] | undefined;
  onSetStatus: (habitId: string, date: string, status: EntryStatus, note?: string | null) => void;
  onSaveNote: (habitId: string, date: string, status: EntryStatus, note: string | null) => void;
  onSetCounter: (habitId: string, date: string, count: number) => void;
  onResetEntry: (habitId: string, date: string) => void;
}

function HabitTileHeader({ habit }: { habit: HabitDto }) {
  const colorMeta = HABIT_COLOR_META[habit.color];
  return (
    <div className="flex min-w-0 items-center gap-2">
      <span
        className={cn(
          'flex h-6 w-6 shrink-0 items-center justify-center rounded-md',
          colorMeta.iconBg,
          colorMeta.iconText,
        )}
      >
        <HabitIconGlyph icon={habit.icon} className="h-3.5 w-3.5" />
      </span>
      <span className="truncate text-sm font-medium">{habit.name}</span>
    </div>
  );
}

function CommentHabitTile({
  habit,
  date,
  entry,
  onSetStatus,
  onSaveNote,
  onResetEntry,
}: Omit<HabitDayTileProps, 'onSetCounter'>) {
  const status = entry?.status ?? null;
  const savedNote = entry?.note ?? null;
  const colorMeta = HABIT_COLOR_META[habit.color];

  const [isEditingNote, setIsEditingNote] = useState(false);
  const [draftNote, setDraftNote] = useState(savedNote ?? '');

  function normalizedDraft(): string | null {
    const trimmed = draftNote.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  function startEditing() {
    setDraftNote(savedNote ?? '');
    setIsEditingNote(true);
  }

  function cancelEditing() {
    setDraftNote(savedNote ?? '');
    setIsEditingNote(false);
  }

  function commitExistingStatusNote() {
    if (!status) {
      return;
    }
    const nextNote = normalizedDraft();
    setIsEditingNote(false);
    if (nextNote !== savedNote) {
      onSaveNote(habit.id, date, status, nextNote);
    }
  }

  function handleStatusToggle(targetStatus: EntryStatus) {
    if (isEditingNote) {
      const nextNote = normalizedDraft();
      setIsEditingNote(false);
      onSetStatus(habit.id, date, targetStatus, nextNote);
      return;
    }

    if (status === targetStatus) {
      onResetEntry(habit.id, date);
      return;
    }

    onSetStatus(habit.id, date, targetStatus);
  }

  function handleInputKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (status) {
        commitExistingStatusNote();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancelEditing();
    }
  }

  function handleInputBlur() {
    if (status) {
      commitExistingStatusNote();
      return;
    }
    if (draftNote.trim().length === 0) {
      setIsEditingNote(false);
    }
  }

  return (
    <div
      className={cn(
        'rounded-xl border border-l-[3px] px-3 py-2.5 transition-colors',
        colorMeta.borderAccent,
        status === 'success' && 'border-emerald-500/35 bg-emerald-500/[0.06]',
        status === 'missed' && 'border-rose-500/35 bg-rose-500/[0.05]',
        status === 'super_fail' &&
          'border-red-700/50 bg-red-600/[0.11] dark:border-red-500/50 dark:bg-red-500/[0.14]',
        status === null && 'border-border bg-card',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <HabitTileHeader habit={habit} />

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            title={status === 'success' ? 'Erledigt (erneut klicken zum Zurücksetzen)' : 'Erfolgreich'}
            aria-label={`${habit.name} am ${date}: Erfolgreich`}
            aria-pressed={status === 'success'}
            onMouseDown={(e) => {
              if (isEditingNote) {
                e.preventDefault();
              }
            }}
            onClick={() => handleStatusToggle('success')}
            className={cn(
              'inline-flex h-7 w-7 items-center justify-center rounded-lg border text-xs transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              status === 'success'
                ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                : 'border-border bg-background/80 text-muted-foreground hover:border-emerald-500/50 hover:text-emerald-600',
            )}
          >
            <Check className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            title={
              status === 'missed'
                ? 'Nicht erfolgreich (erneut klicken zum Zurücksetzen)'
                : 'Nicht erfolgreich'
            }
            aria-label={`${habit.name} am ${date}: Nicht erfolgreich`}
            aria-pressed={status === 'missed'}
            onMouseDown={(e) => {
              if (isEditingNote) {
                e.preventDefault();
              }
            }}
            onClick={() => handleStatusToggle('missed')}
            className={cn(
              'inline-flex h-7 w-7 items-center justify-center rounded-lg border text-xs transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              status === 'missed'
                ? 'border-rose-500 bg-rose-500 text-white shadow-sm'
                : 'border-border bg-background/80 text-muted-foreground hover:border-rose-500/50 hover:text-rose-600',
            )}
          >
            <X className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            title={
              status === 'super_fail'
                ? 'Super-Fail (erneut klicken zum Zurücksetzen)'
                : 'Super-Fail (starker negativer Ausreißer)'
            }
            aria-label={`${habit.name} am ${date}: Super-Fail`}
            aria-pressed={status === 'super_fail'}
            onMouseDown={(e) => {
              if (isEditingNote) {
                e.preventDefault();
              }
            }}
            onClick={() => handleStatusToggle('super_fail')}
            className={cn(
              'inline-flex h-7 w-7 items-center justify-center rounded-lg border text-xs transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              status === 'super_fail'
                ? 'border-red-700 bg-red-700 text-white shadow-sm ring-2 ring-red-500/35'
                : 'border-border bg-background/80 text-muted-foreground hover:border-red-600/60 hover:text-red-600',
            )}
          >
            <OctagonAlert className="h-3.5 w-3.5" />
          </button>

          {!savedNote && !isEditingNote ? (
            <button
              type="button"
              title="Kommentar hinzufügen"
              aria-label={`Kommentar für ${habit.name} am ${date} hinzufügen`}
              onClick={startEditing}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground/75 transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      {!isEditingNote && savedNote ? (
        <button
          type="button"
          onClick={startEditing}
          title="Kommentar bearbeiten"
          className="mt-1.5 flex w-full items-start gap-1.5 border-t border-border/50 pt-1.5 text-left text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none"
        >
          <MessageSquareText className="mt-0.5 h-3 w-3 shrink-0 text-primary" aria-hidden="true" />
          <span className="whitespace-pre-wrap break-words leading-snug">{savedNote}</span>
        </button>
      ) : null}

      {isEditingNote ? (
        <div className="mt-1.5 border-t border-border/50 pt-1.5">
          <input
            type="text"
            value={draftNote}
            onChange={(e) => setDraftNote(e.target.value)}
            onKeyDown={handleInputKeyDown}
            onBlur={handleInputBlur}
            maxLength={300}
            autoFocus
            aria-label={`Kommentar für ${habit.name} am ${date}`}
            placeholder={
              status
                ? 'Kommentar eingeben… (Enter zum Speichern)'
                : 'Kommentar eingeben, dann Status wählen…'
            }
            className="w-full rounded-md border border-input bg-background px-2 py-1 text-xs text-foreground placeholder:text-muted-foreground/75 focus:outline-none focus:ring-1 focus:ring-ring"
          />
          {status === null ? (
            <p className="mt-1 text-[11px] text-muted-foreground">
              Status oben wählen (Ja / Nein / Super-Fail)
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

type PendingCounterAction = { type: 'set'; count: number } | { type: 'reset' };

function SmallCounterHabitTile({
  habit,
  date,
  entry,
  onSetCounter,
  onResetEntry,
}: Pick<HabitDayTileProps, 'habit' | 'date' | 'entry' | 'onSetCounter' | 'onResetEntry'>) {
  const colorMeta = HABIT_COLOR_META[habit.color];
  const serverCount = getEffectiveCount(entry);

  const [localOverride, setLocalOverride] = useState<{
    baseServerCount: number | null;
    targetCount: number | null;
  } | null>(null);

  const pendingRef = useRef<PendingCounterAction | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestRef = useRef({ habitId: habit.id, date, onSetCounter, onResetEntry });

  useEffect(() => {
    latestRef.current = { habitId: habit.id, date, onSetCounter, onResetEntry };
  });

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
        const action = pendingRef.current;
        pendingRef.current = null;
        if (action) {
          const { habitId, date: d, onSetCounter: setFn, onResetEntry: resetFn } =
            latestRef.current;
          if (action.type === 'set') {
            setFn(habitId, d, action.count);
          } else {
            resetFn(habitId, d);
          }
        }
      }
      if (clearTimerRef.current) {
        clearTimeout(clearTimerRef.current);
      }
    };
  }, []);

  const displayCount =
    localOverride && localOverride.baseServerCount === serverCount
      ? localOverride.targetCount
      : serverCount;

  function scheduleAction(action: PendingCounterAction) {
    const nextTarget = action.type === 'set' ? action.count : null;
    setLocalOverride({ baseServerCount: serverCount, targetCount: nextTarget });
    pendingRef.current = action;

    if (clearTimerRef.current) {
      clearTimeout(clearTimerRef.current);
      clearTimerRef.current = null;
    }
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      const pending = pendingRef.current;
      pendingRef.current = null;
      if (!pending) {
        return;
      }
      const { habitId, date: d, onSetCounter: setFn, onResetEntry: resetFn } = latestRef.current;
      if (pending.type === 'set') {
        setFn(habitId, d, pending.count);
      } else {
        resetFn(habitId, d);
      }
      clearTimerRef.current = setTimeout(() => {
        clearTimerRef.current = null;
        setLocalOverride(null);
      }, 150);
    }, 250);
  }

  function handleIncrement() {
    const current = displayCount ?? 0;
    const next = Math.min(1_000_000, current + 1);
    scheduleAction({ type: 'set', count: next });
  }

  function handleDecrement() {
    if (displayCount === null) {
      scheduleAction({ type: 'set', count: 0 });
      return;
    }
    if (displayCount === 0) {
      scheduleAction({ type: 'reset' });
      return;
    }
    scheduleAction({ type: 'set', count: displayCount - 1 });
  }

  const tone = displayCount !== null ? getSmallCounterTone(displayCount) : null;
  const countNum = displayCount ?? 0;
  const visiblePips = Math.min(countNum, 5);
  const overflowPips = Math.max(0, countNum - 5);

  return (
    <div
      className={cn(
        'rounded-xl border border-l-[3px] px-3 py-2.5 transition-colors',
        colorMeta.borderAccent,
        tone ? tone.tileClass : 'border-border bg-card',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <HabitTileHeader habit={habit} />

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            title={
              displayCount === null
                ? 'Erfolgreich (0)'
                : displayCount === 0
                  ? 'Erfolgreich (erneut klicken zum Zurücksetzen)'
                  : 'Zähler um 1 reduzieren'
            }
            aria-label={`${habit.name} am ${date}: ${
              displayCount !== null && displayCount > 0 ? 'Zähler reduzieren' : 'Erfolgreich (0)'
            }`}
            aria-pressed={displayCount === 0}
            onClick={handleDecrement}
            className={cn(
              'inline-flex h-7 w-7 items-center justify-center rounded-lg border text-xs transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              displayCount === 0
                ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                : 'border-border bg-background/80 text-muted-foreground hover:border-emerald-500/50 hover:text-emerald-600',
            )}
          >
            <Check className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            title={
              countNum > 0
                ? `Zähler erhöhen (aktuell ${countNum})`
                : 'Zähler auf 1 setzen (erneut klicken zum Erhöhen)'
            }
            aria-label={`${habit.name} am ${date}: Zähler erhöhen (aktuell ${displayCount ?? 'offen'})`}
            aria-pressed={countNum > 0}
            onClick={handleIncrement}
            className={cn(
              'inline-flex h-7 items-center justify-center gap-0.5 rounded-lg border text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring tabular-nums',
              countNum > 0 && tone
                ? cn('min-w-[2.25rem] px-1.5', tone.pillClass)
                : 'w-7 border-border bg-background/80 text-muted-foreground hover:border-rose-500/50 hover:text-rose-600',
            )}
          >
            <X className="h-3.5 w-3.5 shrink-0" />
            {countNum > 0 ? <span>{countNum}</span> : null}
          </button>
        </div>
      </div>

      {countNum > 0 && tone ? (
        <div className="mt-2 flex items-center justify-between gap-2 border-t border-border/40 pt-1.5">
          <div className="flex items-center gap-1" aria-hidden="true">
            {Array.from({ length: visiblePips }).map((_, idx) => (
              <span
                key={idx}
                className={cn('h-2 w-2 rounded-full transition-colors', tone.dotClass)}
              />
            ))}
            {overflowPips > 0 ? (
              <span className={cn('text-[10px] font-semibold tabular-nums', tone.textClass)}>
                +{overflowPips}
              </span>
            ) : null}
          </div>
          <span className={cn('text-[11px] font-semibold tabular-nums', tone.textClass)}>
            {countNum}×
          </span>
        </div>
      ) : null}
    </div>
  );
}

function LargeCounterHabitTile({
  habit,
  date,
  entry,
  onSetCounter,
  onResetEntry,
}: Pick<HabitDayTileProps, 'habit' | 'date' | 'entry' | 'onSetCounter' | 'onResetEntry'>) {
  const colorMeta = HABIT_COLOR_META[habit.color];
  const savedCount = getEffectiveCount(entry);
  const status = entry?.status ?? null;

  const [isFocused, setIsFocused] = useState(false);
  const [draft, setDraft] = useState('');
  const escapedRef = useRef(false);

  const displayValue = isFocused ? draft : savedCount !== null ? String(savedCount) : '0';

  function handleFocus(e: FocusEvent<HTMLInputElement>) {
    escapedRef.current = false;
    setDraft(savedCount !== null ? String(savedCount) : '0');
    setIsFocused(true);
    e.currentTarget.select();
  }

  function commitValue() {
    setIsFocused(false);
    const trimmed = draft.trim();
    if (trimmed === '') {
      if (entry) {
        onResetEntry(habit.id, date);
      }
      return;
    }

    const parsed = Number.parseInt(trimmed, 10);
    if (Number.isNaN(parsed)) {
      return;
    }
    const nextCount = Math.min(1_000_000, Math.max(0, parsed));
    if (entry === undefined || nextCount !== savedCount) {
      onSetCounter(habit.id, date, nextCount);
    }
  }

  function handleBlur() {
    if (escapedRef.current) {
      escapedRef.current = false;
      setIsFocused(false);
      return;
    }
    commitValue();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.currentTarget.blur();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      escapedRef.current = true;
      setIsFocused(false);
      e.currentTarget.blur();
    }
  }

  return (
    <div
      className={cn(
        'rounded-xl border border-l-[3px] px-3 py-2.5 transition-colors',
        colorMeta.borderAccent,
        status === 'success' && 'border-emerald-500/35 bg-emerald-500/[0.06]',
        status === 'missed' && 'border-rose-500/45 bg-rose-500/[0.08]',
        status === null && 'border-border bg-card',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <HabitTileHeader habit={habit} />

        <div className="flex shrink-0 items-center gap-1.5">
          {status === 'success' ? (
            <span className="hidden text-[11px] font-medium text-emerald-700 dark:text-emerald-300 sm:inline">
              Erfolg
            </span>
          ) : status === 'missed' ? (
            <span className="hidden text-[11px] font-medium text-rose-700 dark:text-rose-300 sm:inline">
              Fail
            </span>
          ) : null}

          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={displayValue}
            onFocus={handleFocus}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            onChange={(e) => {
              const digits = e.target.value.replace(/[^0-9]/g, '');
              if (digits === '') {
                setDraft('');
                return;
              }
              const clamped = Math.min(1_000_000, Number.parseInt(digits, 10));
              setDraft(String(clamped));
            }}
            aria-label={`${habit.name} am ${date}: Zählerwert`}
            title={
              status === null
                ? 'Initial 0 (Enter oder Fokus verlassen bestätigt 0 als Erfolg, > 0 als Fail)'
                : `${formatGermanNumber(savedCount ?? 0)} (${status === 'success' ? 'Erfolg' : 'Fail'})`
            }
            className={cn(
              'h-7 w-24 rounded-lg border px-2 text-right text-xs font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              status === 'success'
                ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : status === 'missed'
                  ? 'border-rose-500/60 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                  : 'border-input bg-background/80 text-muted-foreground focus:text-foreground',
            )}
          />
        </div>
      </div>
    </div>
  );
}

function HabitDayTile(props: HabitDayTileProps) {
  if (props.habit.habitType === 'small_counter') {
    return (
      <SmallCounterHabitTile
        habit={props.habit}
        date={props.date}
        entry={props.entry}
        onSetCounter={props.onSetCounter}
        onResetEntry={props.onResetEntry}
      />
    );
  }

  if (props.habit.habitType === 'large_counter') {
    return (
      <LargeCounterHabitTile
        habit={props.habit}
        date={props.date}
        entry={props.entry}
        onSetCounter={props.onSetCounter}
        onResetEntry={props.onResetEntry}
      />
    );
  }

  return (
    <CommentHabitTile
      habit={props.habit}
      date={props.date}
      entry={props.entry}
      onSetStatus={props.onSetStatus}
      onSaveNote={props.onSaveNote}
      onResetEntry={props.onResetEntry}
    />
  );
}

export function DayRow({
  day,
  habits,
  todayKey,
  yesterdayKey,
  onSetStatus,
  onSaveNote,
  onSetCounter,
  onResetEntry,
}: DayRowProps) {
  const entriesList = Object.values(day.entries);
  const hasAnyEntry = entriesList.length > 0;
  const hasSuperFail = entriesList.some((entry) => entry.status === 'super_fail');
  const isToday = day.date === todayKey;
  const isYesterday = day.date === yesterdayKey;
  const formattedDate = formatGermanDayLabel(day.date);

  return (
    <Card
      className={cn(
        'p-3.5 transition-colors sm:p-4',
        !hasAnyEntry && 'border-dashed border-amber-500/70 bg-amber-500/[0.04]',
        hasSuperFail && 'border-red-500/45',
        isToday && 'ring-1 ring-primary/35',
      )}
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-2">
          {isToday ? (
            <>
              <h2 className="text-base font-bold tracking-tight text-primary">Heute</h2>
              <span className="text-xs capitalize text-muted-foreground">· {formattedDate}</span>
            </>
          ) : isYesterday ? (
            <>
              <h2 className="text-base font-semibold tracking-tight">Gestern</h2>
              <span className="text-xs capitalize text-muted-foreground">· {formattedDate}</span>
            </>
          ) : (
            <h2 className="text-sm font-semibold capitalize tracking-tight">{formattedDate}</h2>
          )}
        </div>

        {!hasAnyEntry ? (
          <Badge
            variant="outline"
            className="border-amber-500/60 bg-amber-500/10 text-[11px] text-amber-700 dark:text-amber-300"
          >
            Nicht erfasst
          </Badge>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {habits.map((habit) => (
          <HabitDayTile
            key={`${habit.id}-${day.date}`}
            habit={habit}
            date={day.date}
            entry={day.entries[habit.id]}
            onSetStatus={onSetStatus}
            onSaveNote={onSaveNote}
            onSetCounter={onSetCounter}
            onResetEntry={onResetEntry}
          />
        ))}
      </div>
    </Card>
  );
}
