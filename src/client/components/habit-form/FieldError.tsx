type Props = {
  message: string | undefined;
};

export function FieldError({ message }: Props) {
  if (!message) {
    return null;
  }
  return (
    <p className="text-xs font-medium text-destructive" data-testid="field-error">
      {message}
    </p>
  );
}
