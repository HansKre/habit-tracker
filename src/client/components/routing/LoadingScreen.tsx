export function LoadingScreen() {
  return (
    <div
      className="flex min-h-screen items-center justify-center bg-background"
      data-testid="loading-screen"
    >
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <p className="text-sm text-muted-foreground">Habit Tracker wird geladen…</p>
      </div>
    </div>
  );
}
