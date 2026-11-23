import { motion } from 'framer-motion';
import { Archive, Check, Flame, MoreHorizontal, Pencil, X } from 'lucide-react';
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
import { HABIT_COLOR_META, HabitIconGlyph } from '@/lib/habit-meta';
import { cn } from '@/lib/utils';

interface HabitTodayCardProps {
  habit: HabitTodayDto;
  index: number;
  onSetStatus: (habitId: string, status: EntryStatus) => void;
  onEdit: (habit: HabitDto) => void;
  onArchive: (habitId: string) => void;
}

export function HabitTodayCard({
  habit,
  index,
  onSetStatus,
  onEdit,
  onArchive,
}: HabitTodayCardProps) {
  const status = habit.todayEntry?.status ?? null;
  const colorMeta = HABIT_COLOR_META[habit.color];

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
        <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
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
                  <Badge variant="missed">Verpasst</Badge>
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
                onClick={() => onSetStatus(habit.id, 'success')}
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
                onClick={() => onSetStatus(habit.id, 'missed')}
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
      </Card>
    </motion.div>
  );
}
