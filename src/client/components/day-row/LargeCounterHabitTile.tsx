import type { EntryStatus, HabitDto } from '@shared/schemas';
import {
  formatLocalDateKeyFromMs,
  getEffectiveCount,
  isImplicitCounterSuccessDate,
} from '@shared/stats';
import { HABIT_COLOR_META } from '@/lib/habit-meta';
import { cn } from '@/lib/utils';
import { AddCommentButton } from './AddCommentButton';
import { HabitTileHeader } from './HabitTileHeader';
import { LargeCounterInput } from './LargeCounterInput';
import { LargeCounterStatusLabel } from './LargeCounterStatusLabel';
import { TileNoteSection } from './TileNoteSection';
import { TILE_BASE_CLASS } from './tile-styles';
import type { DayEntryHandlers, FeedEntry } from './types';
import { useNoteEditor } from './use-note-editor';

type Props = Pick<DayEntryHandlers, 'onSetCounter' | 'onSaveCounterNote' | 'onResetEntry'> & {
  habit: HabitDto;
  date: string;
  todayKey: string;
  entry: FeedEntry | undefined;
};

export function LargeCounterHabitTile({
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
  const savedCount = getEffectiveCount(entry);
  const isActiveDay = isImplicitCounterSuccessDate(habit, date, todayKey, formatLocalDateKeyFromMs);
  const isImplicitSuccess = entry === undefined && isActiveDay;
  const effectiveStatus: EntryStatus | null = entry
    ? entry.status
    : isImplicitSuccess
      ? 'success'
      : null;
  const effectiveCount = entry ? savedCount : isImplicitSuccess ? 0 : null;
  const note = useNoteEditor(savedNote);

  function commitNote() {
    const nextNote = note.normalizedDraft();
    note.stop();
    if (nextNote !== savedNote) {
      onSaveCounterNote(habit.id, date, effectiveCount ?? 0, nextNote);
    }
  }

  function commitCount(value: number | null) {
    if (value === null) {
      if (!entry) {
        return;
      }
      // A note on an implicit-success day must survive: store 0 instead of deleting.
      if (savedNote !== null && isActiveDay) {
        onSetCounter(habit.id, date, 0);
      } else {
        onResetEntry(habit.id, date);
      }
      return;
    }
    if (isImplicitSuccess && value === 0) {
      return;
    }
    if (entry === undefined || value !== savedCount) {
      onSetCounter(habit.id, date, value);
    }
  }

  return (
    <div
      data-testid="large-counter-habit-tile"
      className={cn(
        TILE_BASE_CLASS,
        colorMeta.borderAccent,
        effectiveStatus === 'success' && 'border-emerald-500/35 bg-emerald-500/[0.06]',
        effectiveStatus === 'missed' && 'border-rose-500/45 bg-rose-500/[0.08]',
        effectiveStatus === null && 'border-border bg-card',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <HabitTileHeader habit={habit} />

        <div
          className="flex shrink-0 items-center gap-1"
          data-testid="large-counter-habit-tile-actions"
        >
          <LargeCounterStatusLabel status={effectiveStatus} />
          <LargeCounterInput
            label={`${habit.name} am ${date}: Zählerwert`}
            count={effectiveCount}
            status={effectiveStatus}
            isImplicitSuccess={isImplicitSuccess}
            onCommit={commitCount}
          />
          {!savedNote && !note.isEditing ? (
            <AddCommentButton habitName={habit.name} date={date} onClick={note.start} />
          ) : null}
        </div>
      </div>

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
