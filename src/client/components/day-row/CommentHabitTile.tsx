import { Check, OctagonAlert, X } from 'lucide-react';
import type { EntryStatus, HabitDto } from '@shared/schemas';
import { HABIT_COLOR_META } from '@/lib/habit-meta';
import { cn } from '@/lib/utils';
import { AddCommentButton } from './AddCommentButton';
import { HabitTileHeader } from './HabitTileHeader';
import { StatusToggleButton } from './StatusToggleButton';
import { TileNoteSection } from './TileNoteSection';
import {
  SUCCESS_TOGGLE_ACTIVE,
  SUCCESS_TOGGLE_IDLE,
  TILE_BASE_CLASS,
  TOGGLE_IDLE_CLASS,
} from './tile-styles';
import type { DayEntryHandlers, FeedEntry } from './types';
import { useNoteEditor } from './use-note-editor';

type Props = Pick<DayEntryHandlers, 'onSetStatus' | 'onSaveNote' | 'onResetEntry'> & {
  habit: HabitDto;
  date: string;
  entry: FeedEntry | undefined;
};

const STATUS_BUTTONS: ReadonlyArray<{
  status: EntryStatus;
  label: string;
  idleTitle: string;
  activeTitle: string;
  activeClassName: string;
  idleClassName: string;
  Icon: typeof Check;
}> = [
  {
    status: 'success',
    label: 'Erfolgreich',
    idleTitle: 'Erfolgreich',
    activeTitle: 'Erledigt (erneut klicken zum Zurücksetzen)',
    activeClassName: SUCCESS_TOGGLE_ACTIVE,
    idleClassName: SUCCESS_TOGGLE_IDLE,
    Icon: Check,
  },
  {
    status: 'missed',
    label: 'Nicht erfolgreich',
    idleTitle: 'Nicht erfolgreich',
    activeTitle: 'Nicht erfolgreich (erneut klicken zum Zurücksetzen)',
    activeClassName: 'border-rose-500 bg-rose-500 text-white shadow-sm',
    idleClassName: `${TOGGLE_IDLE_CLASS} hover:border-rose-500/50 hover:text-rose-600`,
    Icon: X,
  },
  {
    status: 'super_fail',
    label: 'Super-Fail',
    idleTitle: 'Super-Fail (starker negativer Ausreißer)',
    activeTitle: 'Super-Fail (erneut klicken zum Zurücksetzen)',
    activeClassName: 'border-red-700 bg-red-700 text-white shadow-sm ring-2 ring-red-500/35',
    idleClassName: `${TOGGLE_IDLE_CLASS} hover:border-red-600/60 hover:text-red-600`,
    Icon: OctagonAlert,
  },
];

export function CommentHabitTile({
  habit,
  date,
  entry,
  onSetStatus,
  onSaveNote,
  onResetEntry,
}: Props) {
  const status = entry?.status ?? null;
  const savedNote = entry?.note ?? null;
  const colorMeta = HABIT_COLOR_META[habit.color];
  const note = useNoteEditor(savedNote);

  function commitExistingStatusNote() {
    if (!status) {
      return;
    }
    const nextNote = note.normalizedDraft();
    note.stop();
    if (nextNote !== savedNote) {
      onSaveNote(habit.id, date, status, nextNote);
    }
  }

  function handleStatusToggle(targetStatus: EntryStatus) {
    if (note.isEditing) {
      const nextNote = note.normalizedDraft();
      note.stop();
      onSetStatus(habit.id, date, targetStatus, nextNote);
      return;
    }
    if (status === targetStatus) {
      onResetEntry(habit.id, date);
      return;
    }
    onSetStatus(habit.id, date, targetStatus);
  }

  return (
    <div
      data-testid="comment-habit-tile"
      className={cn(
        TILE_BASE_CLASS,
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

        <div className="flex shrink-0 items-center gap-1" data-testid="comment-habit-tile-actions">
          {STATUS_BUTTONS.map(({ Icon, ...button }) => (
            <StatusToggleButton
              key={button.status}
              title={status === button.status ? button.activeTitle : button.idleTitle}
              ariaLabel={`${habit.name} am ${date}: ${button.label}`}
              pressed={status === button.status}
              preserveFocus={note.isEditing}
              activeClassName={button.activeClassName}
              idleClassName={button.idleClassName}
              onClick={() => handleStatusToggle(button.status)}
            >
              <Icon className="h-3.5 w-3.5" />
            </StatusToggleButton>
          ))}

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
        canCommitImmediately={status !== null}
        pendingHint="Status oben wählen (Ja / Nein / Super-Fail)"
        onCommit={commitExistingStatusNote}
      />
    </div>
  );
}
