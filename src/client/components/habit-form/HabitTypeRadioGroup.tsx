import { useRef, type KeyboardEvent } from 'react';
import { HABIT_TYPES, type HabitType } from '@shared/schemas';
import { Label } from '@/components/ui/label';
import { FieldError } from './FieldError';
import { HabitTypeOption } from './HabitTypeOption';

type Props = {
  value: HabitType | null;
  error: string | undefined;
  onChange: (habitType: HabitType) => void;
};

const LABEL_ID = 'habit-type-label';
const NEXT_KEYS = new Set(['ArrowDown', 'ArrowRight']);
const PREV_KEYS = new Set(['ArrowUp', 'ArrowLeft']);

/** WAI-ARIA radio group: one tab stop, arrow keys move and select. */
export function HabitTypeRadioGroup({ value, error, onChange }: Props) {
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const selectedIndex = value ? HABIT_TYPES.indexOf(value) : -1;
  const tabbableIndex = Math.max(0, selectedIndex);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = NEXT_KEYS.has(event.key) ? 1 : PREV_KEYS.has(event.key) ? -1 : 0;
    if (step === 0) {
      return;
    }
    event.preventDefault();
    const count = HABIT_TYPES.length;
    const nextIndex = (tabbableIndex + step + count) % count;
    const nextType = HABIT_TYPES[nextIndex];
    if (nextType) {
      onChange(nextType);
      optionRefs.current[nextIndex]?.focus();
    }
  }

  return (
    <div className="space-y-2" data-testid="habit-type-radio-group">
      <Label id={LABEL_ID}>Art des Habits</Label>
      <div
        className="grid gap-2"
        role="radiogroup"
        aria-labelledby={LABEL_ID}
        onKeyDown={handleKeyDown}
      >
        {HABIT_TYPES.map((typeKey, idx) => (
          <HabitTypeOption
            key={typeKey}
            ref={(node) => {
              optionRefs.current[idx] = node;
            }}
            habitType={typeKey}
            selected={value === typeKey}
            tabbable={idx === tabbableIndex}
            onSelect={() => onChange(typeKey)}
          />
        ))}
      </div>
      <FieldError message={error} />
    </div>
  );
}
