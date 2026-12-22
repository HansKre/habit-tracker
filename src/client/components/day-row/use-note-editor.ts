import { useState } from 'react';

export type NoteEditor = {
  isEditing: boolean;
  draft: string;
  setDraft: (next: string) => void;
  start: () => void;
  cancel: () => void;
  stop: () => void;
  /** Trimmed draft, or null when empty. */
  normalizedDraft: () => string | null;
};

export function useNoteEditor(savedNote: string | null): NoteEditor {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(savedNote ?? '');

  return {
    isEditing,
    draft,
    setDraft,
    start: () => {
      setDraft(savedNote ?? '');
      setIsEditing(true);
    },
    cancel: () => {
      setDraft(savedNote ?? '');
      setIsEditing(false);
    },
    stop: () => setIsEditing(false),
    normalizedDraft: () => {
      const trimmed = draft.trim();
      return trimmed.length > 0 ? trimmed : null;
    },
  };
}
