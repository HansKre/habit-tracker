export function DayFeedSkeleton() {
  return (
    <div className="space-y-3" aria-label="Lade Tagesliste" data-testid="day-feed-skeleton">
      {[0, 1, 2, 3].map((item) => (
        <div key={item} className="h-28 animate-pulse rounded-xl border bg-card/60" />
      ))}
    </div>
  );
}
