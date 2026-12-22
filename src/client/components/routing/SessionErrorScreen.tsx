import { Button } from '@/components/ui/button';

type Props = {
  message: string;
  onRetry: () => void;
};

export function SessionErrorScreen({ message, onRetry }: Props) {
  return (
    <div
      className="flex min-h-screen items-center justify-center bg-background px-4"
      data-testid="session-error-screen"
    >
      <div className="w-full max-w-sm space-y-4 rounded-2xl border bg-card p-6 text-center shadow-sm">
        <p className="text-base font-semibold">Keine Verbindung</p>
        <p className="text-sm text-muted-foreground">{message}</p>
        <Button type="button" onClick={onRetry}>
          Erneut versuchen
        </Button>
      </div>
    </div>
  );
}
