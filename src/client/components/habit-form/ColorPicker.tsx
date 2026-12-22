import { HABIT_COLORS, type HabitColor } from '@shared/schemas';
import { Label } from '@/components/ui/label';
import { HABIT_COLOR_META } from '@/lib/habit-meta';
import { cn } from '@/lib/utils';

type Props = {
  value: HabitColor;
  onChange: (color: HabitColor) => void;
};

export function ColorPicker({ value, onChange }: Props) {
  return (
    <div className="space-y-2" data-testid="color-picker">
      <Label>Farbe</Label>
      <div className="flex flex-wrap gap-2.5">
        {HABIT_COLORS.map((colorKey) => {
          const { label, swatch } = HABIT_COLOR_META[colorKey];
          const selected = value === colorKey;
          return (
            <button
              key={colorKey}
              type="button"
              onClick={() => onChange(colorKey)}
              title={label}
              aria-label={`Farbe ${label}`}
              aria-pressed={selected}
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-full border transition-transform',
                selected
                  ? 'scale-110 border-foreground ring-2 ring-foreground/20'
                  : 'border-transparent hover:scale-105',
              )}
            >
              <span className={cn('h-6 w-6 rounded-full', swatch)} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
