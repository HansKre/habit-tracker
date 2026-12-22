import type { Ref } from 'react';
import type { HabitType } from '@shared/schemas';
import { HABIT_TYPE_META } from '@/lib/habit-meta';
import { cn } from '@/lib/utils';

type Props = {
  ref?: Ref<HTMLButtonElement>;
  habitType: HabitType;
  selected: boolean;
  tabbable: boolean;
  onSelect: () => void;
};

export function HabitTypeOption({ ref, habitType, selected, tabbable, onSelect }: Props) {
  const meta = HABIT_TYPE_META[habitType];
  const TypeIcon = meta.icon;
  return (
    <button
      ref={ref}
      type="button"
      role="radio"
      aria-checked={selected}
      tabIndex={tabbable ? 0 : -1}
      onClick={onSelect}
      data-testid="habit-type-option"
      className={cn(
        'flex items-start gap-3 rounded-xl border p-2.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        selected
          ? 'border-primary bg-primary/[0.08] ring-2 ring-primary/20'
          : 'border-border bg-background hover:bg-accent/60',
      )}
    >
      <span
        className={cn(
          'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
          selected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
        )}
      >
        <TypeIcon className="h-4 w-4" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium leading-tight">{meta.label}</span>
        <span className="mt-0.5 block text-xs text-muted-foreground">{meta.description}</span>
      </span>
    </button>
  );
}
