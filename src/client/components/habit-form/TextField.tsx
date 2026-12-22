import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { FieldError } from './FieldError';

type Props = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  maxLength: number;
  error: string | undefined;
  multiline?: boolean;
  autoFocus?: boolean;
};

export function TextField({
  id,
  label,
  value,
  onChange,
  placeholder,
  maxLength,
  error,
  multiline = false,
  autoFocus = false,
}: Props) {
  const shared = {
    id,
    value,
    placeholder,
    maxLength,
    'aria-invalid': Boolean(error),
  };
  return (
    <div className="space-y-1.5" data-testid={`text-field-${id}`}>
      <Label htmlFor={id}>{label}</Label>
      {multiline ? (
        <Textarea {...shared} rows={2} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <Input {...shared} autoFocus={autoFocus} onChange={(e) => onChange(e.target.value)} />
      )}
      <FieldError message={error} />
    </div>
  );
}
