export function RouteFallback() {
  return (
    <div className="space-y-4" aria-label="Seite wird geladen" data-testid="route-fallback">
      <div className="h-8 w-52 animate-pulse rounded-lg bg-muted/70" />
      <div className="h-28 animate-pulse rounded-xl border bg-card/60" />
      <div className="h-28 animate-pulse rounded-xl border bg-card/60" />
    </div>
  );
}
