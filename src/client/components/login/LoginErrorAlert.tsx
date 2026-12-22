type Props = {
  message: string;
};

export function LoginErrorAlert({ message }: Props) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
      data-testid="login-error-alert"
    >
      {message}
    </div>
  );
}
