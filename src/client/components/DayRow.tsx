import { useState, type KeyboardEvent } from 'react';
import { Check, MessageSquarePlus, MessageSquareText, OctagonAlert, X } from 'lucide-react';
import type { DayFeedItemDto, EntryStatus, HabitDto } from '@shared/schemas';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { HABIT_COLOR_META, HabitIconGlyph } from '@/lib/habit-meta';
import { cn } from '@/lib/utils';

interface DayRowProps {
  day: DayFeedItemDto;
  habits: HabitDto[];
  todayKey: string;
  yesterdayKey: string;
  onSetStatus: (habitId: string, date: string, status: EntryStatus, note?: string | null) => void;
  onSaveNote: (habitId: string, date: string, status: EntryStatus, note: string | null) => void;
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
  onResetEntry: (habitId: string, date: string) => void;
}

function HabitDayTile({
  habit,
  date,
  entry,
  onSetStatus,
  onSaveNote,
  onResetEntry,
}: HabitDayTileProps) {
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

export function DayRow({
  day,
  habits,
  todayKey,
  yesterdayKey,
  onSetStatus,
  onSaveNote,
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
            onResetEntry={onResetEntry}
          />
        ))}
      </div>
    </Card>
  );
}
