import { MIN_TRACKING_DATE } from '@shared/schemas';
import { formatLocalDateKey } from '@shared/stats';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FieldError } from './FieldError';
import { TrackingStartHint } from './TrackingStartHint';

type Props = {
  value: string;
  onChange: (value: string) => void;
  error: string | undefined;
};

const FIELD_ID = 'habit-tracking-start';

export function TrackingStartField({ value, onChange, error }: Props) {
  return (
    <div className="space-y-1.5" data-testid="tracking-start-field">
      <Label htmlFor={FIELD_ID}>Zählt in Statistik ab</Label>
      <Input
        id={FIELD_ID}
        type="date"
        value={value}
        min={MIN_TRACKING_DATE}
        max={formatLocalDateKey()}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={`${FIELD_ID}-hint`}
      />
      <TrackingStartHint id={`${FIELD_ID}-hint`} />
      <FieldError message={error} />
    </div>
  );
}
