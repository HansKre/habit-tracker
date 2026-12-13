import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Archive,
  Check,
  Flame,
  MessageSquare,
  MessageSquareText,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  X,
} from 'lucide-react';
import type { EntryStatus, HabitDto, HabitTodayDto } from '@shared/schemas';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Textarea } from '@/components/ui/textarea';
import { HABIT_COLOR_META, HabitIconGlyph } from '@/lib/habit-meta';
import { cn } from '@/lib/utils';

interface HabitTodayCardProps {
  habit: HabitTodayDto;
  selectedDate: string;
  index: number;
  onSetStatus: (habitId: string, status: EntryStatus, note?: string | null) => void;
  onSaveNote: (habitId: string, status: EntryStatus, note: string | null) => void;
  onResetEntry: (habitId: string) => void;
  onEdit: (habit: HabitDto) => void;
  onArchive: (habitId: string) => void;
  isSaving?: boolean;
}

export function HabitTodayCard({
  habit,
  selectedDate,
  index,
  onSetStatus,
  onSaveNote,
  onResetEntry,
  onEdit,
  onArchive,
  isSaving = false,
}: HabitTodayCardProps) {
  const status = habit.todayEntry?.status ?? null;
  const savedNote = habit.todayEntry?.note ?? null;
  const colorMeta = HABIT_COLOR_META[habit.color];

  const [commentOpen, setCommentOpen] = useState(false);
  const [commentDraft, setCommentDraft] = useState(savedNote ?? '');

  function openCommentEditor() {
    setCommentDraft(savedNote ?? '');
    setCommentOpen(true);
  }

  function closeCommentEditor() {
    setCommentDraft(savedNote ?? '');
    setCommentOpen(false);
  }

  function normalizedDraft(): string | null {
    const trimmed = commentDraft.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  function handleStatusButtonClick(nextStatus: EntryStatus) {
    if (commentOpen) {
      const nextNote = normalizedDraft();
      onSetStatus(habit.id, nextStatus, nextNote);
      setCommentOpen(false);
      return;
    }
    onSetStatus(habit.id, nextStatus);
  }

  function handleSaveCommentWithStatus(targetStatus: EntryStatus) {
    onSaveNote(habit.id, targetStatus, normalizedDraft());
    setCommentOpen(false);
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.2, delay: Math.min(index * 0.04, 0.24) }}
    >
      <Card
        className={cn(
          'relative overflow-hidden border-l-4 transition-all duration-200',
          colorMeta.borderAccent,
          status === 'success' &&
            'border-emerald-500/40 bg-emerald-500/[0.04] dark:bg-emerald-500/[0.06]',
          status === 'missed' &&
            'border-rose-500/35 bg-rose-500/[0.03] dark:bg-rose-500/[0.05]',
        )}
      >
        <div className="p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3.5">
              <motion.div
                key={status ?? 'open'}
                initial={{ scale: 0.9 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                className={cn(
                  'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
                  colorMeta.iconBg,
                  colorMeta.iconText,
                )}
              >
                <HabitIconGlyph icon={habit.icon} className="h-5 w-5" />
              </motion.div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="truncate text-base font-semibold tracking-tight">{habit.name}</h3>
                  {status === 'success' ? (
                    <Badge variant="success">Erledigt</Badge>
                  ) : status === 'missed' ? (
                    <Badge variant="missed">Nicht erfolgreich</Badge>
                  ) : (
                    <Badge variant="outline">Offen</Badge>
                  )}
                  {habit.currentStreak > 0 ? (
                    <Badge variant="secondary" className="gap-1">
                      <Flame className="h-3 w-3 text-amber-500" aria-hidden="true" />
                      {habit.currentStreak} {habit.currentStreak === 1 ? 'Tag' : 'Tage'}
                    </Badge>
                  ) : null}
                </div>

                {habit.description ? (
                  <p className="line-clamp-2 text-sm text-muted-foreground">{habit.description}</p>
                ) : null}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <div className="flex flex-1 items-center gap-2 sm:flex-none">
                <Button
                  type="button"
                  size="sm"
                  variant={status === 'success' ? 'success' : 'outline'}
                  disabled={isSaving}
                  onClick={() => handleStatusButtonClick('success')}
                  aria-pressed={status === 'success'}
                  className={cn(
                    'flex-1 sm:flex-none',
                    status === 'success' && 'ring-2 ring-emerald-500/30',
                  )}
                >
                  <Check className="h-4 w-4" />
                  Erfolgreich
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant={status === 'missed' ? 'destructive' : 'outline'}
                  disabled={isSaving}
                  onClick={() => handleStatusButtonClick('missed')}
                  aria-pressed={status === 'missed'}
                  className={cn(
                    'flex-1 sm:flex-none',
                    status === 'missed' && 'ring-2 ring-destructive/30',
                  )}
                >
                  <X className="h-4 w-4" />
                  Nicht erfolgreich
                </Button>
              </div>

              <Button
                type="button"
                size="icon"
                variant={commentOpen || savedNote ? 'secondary' : 'ghost'}
                aria-label={`Kommentar für ${habit.name}`}
                aria-expanded={commentOpen}
                onClick={() => (commentOpen ? closeCommentEditor() : openCommentEditor())}
                className={cn(savedNote && !commentOpen && 'text-primary')}
              >
                {savedNote ? (
                  <MessageSquareText className="h-4 w-4" />
                ) : (
                  <MessageSquare className="h-4 w-4" />
                )}
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={`Optionen für ${habit.name}`}
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => onEdit(habit)}>
                    <Pencil className="h-4 w-4" />
                    Bearbeiten
                  </DropdownMenuItem>
                  {habit.todayEntry ? (
                    <DropdownMenuItem onClick={() => onResetEntry(habit.id)}>
                      <RotateCcw className="h-4 w-4" />
                      Eintrag zurücksetzen
                    </DropdownMenuItem>
                  ) : null}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => onArchive(habit.id)}
                    className="text-destructive focus:text-destructive"
                  >
                    <Archive className="h-4 w-4" />
                    Archivieren
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {!commentOpen && savedNote ? (
            <button
              type="button"
              onClick={openCommentEditor}
              className="mt-3 flex w-full items-start gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-left text-xs text-muted-foreground transition-colors hover:bg-muted/70"
            >
              <MessageSquareText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="line-clamp-2 whitespace-pre-wrap break-words">{savedNote}</span>
            </button>
          ) : null}

          {commentOpen ? (
            <div className="mt-3 space-y-2.5 rounded-xl border bg-muted/30 p-3">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <label htmlFor={`comment-${habit.id}-${selectedDate}`} className="font-medium">
                  Tageskommentar
                </label>
                <span className="tabular-nums">{commentDraft.length}/300</span>
              </div>

              <Textarea
                id={`comment-${habit.id}-${selectedDate}`}
                value={commentDraft}
                onChange={(e) => setCommentDraft(e.target.value)}
                maxLength={300}
                rows={2}
                placeholder="Notiz zu diesem Habit an diesem Tag…"
                className="min-h-[64px] resize-y bg-background text-sm"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                {status ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={isSaving}
                      onClick={() => handleSaveCommentWithStatus(status)}
                    >
                      Kommentar speichern
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={closeCommentEditor}>
                      Abbrechen
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-muted-foreground">
                      Status wählen, um Kommentar zu speichern:
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="success"
                      disabled={isSaving}
                      onClick={() => handleSaveCommentWithStatus('success')}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Erfolgreich speichern
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      disabled={isSaving}
                      onClick={() => handleSaveCommentWithStatus('missed')}
                    >
                      <X className="h-3.5 w-3.5" />
                      Nicht erfolgreich speichern
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={closeCommentEditor}>
                      Abbrechen
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </Card>
    </motion.div>
  );
}
