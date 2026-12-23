import type { DayCompletionLevel } from './day-completion';

export const COMPLETION_LEVEL_CLASSES: Record<DayCompletionLevel, string> = {
  0: 'border-border bg-muted/60 hover:bg-muted',
  1: 'border-emerald-500/20 bg-emerald-500/15 hover:bg-emerald-500/25',
  2: 'border-emerald-500/30 bg-emerald-500/35 hover:bg-emerald-500/45',
  3: 'border-emerald-500/40 bg-emerald-500/60 hover:bg-emerald-500/70',
  4: 'border-emerald-600 bg-emerald-500 text-white hover:bg-emerald-600',
};

export const UNTRACKED_DAY_CLASS =
  'border-dashed border-amber-500/70 bg-amber-500/[0.08] hover:bg-amber-500/15';

export const SUPER_FAIL_DAY_CLASS = 'border-2 border-red-500';

export const COMPLETION_LEVELS = [0, 1, 2, 3, 4] as const;
