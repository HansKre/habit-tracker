import { Check, X } from 'lucide-react';
import type { HabitDto } from '@shared/schemas';
import {
  formatLocalDateKeyFromMs,
  getEffectiveCount,
  isImplicitCounterSuccessDate,
} from '@shared/stats';
import { getSmallCounterTone, HABIT_COLOR_META } from '@/lib/habit-meta';
import { cn } from '@/lib/utils';
import { AddCommentButton } from './AddCommentButton';
import { HabitTileHeader } from './HabitTileHeader';
import { SmallCounterPips } from './SmallCounterPips';
import { StatusToggleButton } from './StatusToggleButton';
import { TileNoteSection } from './TileNoteSection';
import { SUCCESS_TOGGLE_ACTIVE, SUCCESS_TOGGLE_IDLE, TILE_BASE_CLASS } from './tile-styles';
import type { DayEntryHandlers, FeedEntry } from './types';
import { useDebouncedCounter, type PendingCounterAction } from './use-debounced-counter';
import { useNoteEditor } from './use-note-editor';

type Props = Pick<DayEntryHandlers, 'onSetCounter' | 'onSaveCounterNote' | 'onResetEntry'> & {
  habit: HabitDto;
  date: string;
  todayKey: string;
  entry: FeedEntry | undefined;
};

const MAX_COUNT = 1_000_000;

function getDecrementTitle(displayCount: number | null, isActiveDay: boolean): string {
  if (displayCount === null) {
    return 'Erfolgreich (0)';
  }
  if (displayCount === 0) {
    return isActiveDay ? '0 (automatisch Erfolg)' : 'Erfolgreich (erneut klicken zum Zurücksetzen)';
  }
  return 'Zähler um 1 reduzieren';
}

export function SmallCounterHabitTile({
  habit,
  date,
  todayKey,
  entry,
  onSetCounter,
  onSaveCounterNote,
  onResetEntry,
}: Props) {
  const colorMeta = HABIT_COLOR_META[habit.color];
  const savedNote = entry?.note ?? null;
  const isActiveDay = isImplicitCounterSuccessDate(habit, date, todayKey, formatLocalDateKeyFromMs);
  const serverCount = entry ? getEffectiveCount(entry) : isActiveDay ? 0 : null;
  const note = useNoteEditor(savedNote);

  const counter = useDebouncedCounter(serverCount, (action: PendingCounterAction) => {
    if (action.type === 'set') {
      onSetCounter(habit.id, date, action.count);
    } else {
      onResetEntry(habit.id, date);
    }
  });
  const { displayCount } = counter;

  /** While a note is being typed, send count and note together right away. */
  function sendWithNote(count: number) {
    const nextNote = note.normalizedDraft();
    note.stop();
    counter.cancel();
    onSetCounter(habit.id, date, count, nextNote);
  }

  function commitNote() {
    const nextNote = note.normalizedDraft();
    note.stop();
    if (nextNote !== savedNote) {
      counter.cancel();
      onSaveCounterNote(habit.id, date, displayCount ?? 0, nextNote);
    }
  }

  function handleIncrement() {
    const next = Math.min(MAX_COUNT, (displayCount ?? 0) + 1);
    if (note.isEditing) {
      sendWithNote(next);
      return;
    }
    counter.schedule({ type: 'set', count: next });
  }

  function handleDecrement() {
    if (note.isEditing) {
      sendWithNote(displayCount === null || displayCount <= 1 ? 0 : displayCount - 1);
      return;
    }
    if (displayCount === null) {
      counter.schedule({ type: 'set', count: 0 });
      return;
    }
    if (displayCount === 0) {
      if (!isActiveDay && savedNote === null) {
        counter.schedule({ type: 'reset' });
      }
      return;
    }
    counter.schedule({ type: 'set', count: displayCount - 1 });
  }

  const tone = displayCount !== null ? getSmallCounterTone(displayCount) : null;
  const countNum = displayCount ?? 0;

  return (
    <div
      data-testid="small-counter-habit-tile"
      className={cn(
        TILE_BASE_CLASS,
        colorMeta.borderAccent,
        tone ? tone.tileClass : 'border-border bg-card',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <HabitTileHeader habit={habit} />

        <div
          className="flex shrink-0 items-center gap-1"
          data-testid="small-counter-habit-tile-actions"
        >
          <StatusToggleButton
            title={getDecrementTitle(displayCount, isActiveDay)}
            ariaLabel={`${habit.name} am ${date}: ${
              displayCount !== null && displayCount > 0 ? 'Zähler reduzieren' : 'Erfolgreich (0)'
            }`}
            pressed={displayCount === 0}
            preserveFocus={note.isEditing}
            activeClassName={SUCCESS_TOGGLE_ACTIVE}
            idleClassName={SUCCESS_TOGGLE_IDLE}
            onClick={handleDecrement}
          >
            <Check className="h-3.5 w-3.5" />
          </StatusToggleButton>

          <StatusToggleButton
            title={
              countNum > 0
                ? `Zähler erhöhen (aktuell ${countNum})`
                : 'Zähler auf 1 setzen (erneut klicken zum Erhöhen)'
            }
            ariaLabel={`${habit.name} am ${date}: Zähler erhöhen (aktuell ${displayCount ?? 'offen'})`}
            pressed={countNum > 0}
            preserveFocus={note.isEditing}
            activeClassName={cn('min-w-[2.25rem] px-1.5', tone?.pillClass)}
            idleClassName="w-7 border-border bg-background/80 text-muted-foreground hover:border-rose-500/50 hover:text-rose-600"
            className="gap-0.5 font-semibold tabular-nums"
            onClick={handleIncrement}
          >
            <X className="h-3.5 w-3.5 shrink-0" />
            {countNum > 0 ? <span>{countNum}</span> : null}
          </StatusToggleButton>

          {!savedNote && !note.isEditing ? (
            <AddCommentButton habitName={habit.name} date={date} onClick={note.start} />
          ) : null}
        </div>
      </div>

      {countNum > 0 && tone ? <SmallCounterPips count={countNum} tone={tone} /> : null}

      <TileNoteSection
        habitName={habit.name}
        date={date}
        savedNote={savedNote}
        editor={note}
        canCommitImmediately
        onCommit={commitNote}
      />
    </div>
  );
}
