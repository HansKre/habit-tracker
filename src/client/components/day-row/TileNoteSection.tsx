import type { KeyboardEvent } from 'react';
import { MessageSquareText } from 'lucide-react';
import type { NoteEditor } from './use-note-editor';

type Props = {
  habitName: string;
  date: string;
  savedNote: string | null;
  editor: NoteEditor;
  canCommitImmediately: boolean;
  pendingHint?: string;
  onCommit: () => void;
};

export function TileNoteSection({
  habitName,
  date,
  savedNote,
  editor,
  canCommitImmediately,
  pendingHint,
  onCommit,
}: Props) {
  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (canCommitImmediately) {
        onCommit();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      editor.cancel();
    }
  }

  function handleBlur() {
    if (canCommitImmediately) {
      onCommit();
      return;
    }
    if (editor.draft.trim().length === 0) {
      editor.stop();
    }
  }

  if (!editor.isEditing && savedNote) {
    return (
      <button
        type="button"
        onClick={editor.start}
        title="Kommentar bearbeiten"
        data-testid="tile-note-saved"
        className="mt-1.5 flex w-full items-start gap-1.5 border-t border-border/50 pt-1.5 text-left text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none"
      >
        <MessageSquareText className="mt-0.5 h-3 w-3 shrink-0 text-primary" aria-hidden="true" />
        <span className="whitespace-pre-wrap break-words leading-snug">{savedNote}</span>
      </button>
    );
  }

  if (!editor.isEditing) {
    return null;
  }

  return (
    <div className="mt-1.5 border-t border-border/50 pt-1.5" data-testid="tile-note-section">
      <input
        type="text"
        value={editor.draft}
        onChange={(e) => editor.setDraft(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        maxLength={300}
        autoFocus
        aria-label={`Kommentar für ${habitName} am ${date}`}
        placeholder={
          canCommitImmediately
            ? 'Kommentar eingeben… (Enter zum Speichern)'
            : 'Kommentar eingeben, dann Status wählen…'
        }
        className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-base text-foreground placeholder:text-muted-foreground/75 focus:outline-none focus:ring-1 focus:ring-ring sm:px-2 sm:py-1 sm:text-xs"
      />
      {!canCommitImmediately && pendingHint ? (
        <p className="mt-1 text-[11px] text-muted-foreground">{pendingHint}</p>
      ) : null}
    </div>
  );
}
