import { MIN_TRACKING_DATE } from '@shared/schemas';

type Props = {
  value: string;
  max: string;
  onChange: (date: string) => void;
};

export function DateJumpInput({ value, max, onChange }: Props) {
  return (
    <input
      type="date"
      aria-label="Zu Datum springen"
      min={MIN_TRACKING_DATE}
      max={max}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      data-testid="date-jump-input"
      className="h-9 rounded-lg border border-input bg-background px-2.5 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
    />
  );
}
