import { HABIT_ICONS, type HabitColor, type HabitIcon } from '@shared/schemas';
import { Label } from '@/components/ui/label';
import { HABIT_COLOR_META, HABIT_ICON_META, HabitIconGlyph } from '@/lib/habit-meta';
import { cn } from '@/lib/utils';

type Props = {
  value: HabitIcon;
  color: HabitColor;
  onChange: (icon: HabitIcon) => void;
};

export function IconPicker({ value, color, onChange }: Props) {
  const colorMeta = HABIT_COLOR_META[color];
  return (
    <div className="space-y-2" data-testid="icon-picker">
      <Label>Icon</Label>
      <div className="grid grid-cols-6 gap-2">
        {HABIT_ICONS.map((iconKey) => {
          const { label } = HABIT_ICON_META[iconKey];
          const selected = value === iconKey;
          return (
            <button
              key={iconKey}
              type="button"
              onClick={() => onChange(iconKey)}
              title={label}
              aria-label={`Icon ${label}`}
              aria-pressed={selected}
              className={cn(
                'flex h-10 items-center justify-center rounded-xl border transition-all',
                selected
                  ? cn(
                      'border-primary ring-2 ring-primary/25',
                      colorMeta.iconBg,
                      colorMeta.iconText,
                    )
                  : 'border-border bg-background text-muted-foreground hover:bg-accent hover:text-foreground',
              )}
            >
              <HabitIconGlyph icon={iconKey} className="h-4 w-4" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
