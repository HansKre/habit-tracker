export function HistorySkeleton() {
  return (
    <div className="space-y-4" data-testid="history-skeleton">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="h-24 animate-pulse rounded-xl border bg-card/60" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <div key={item} className="h-64 animate-pulse rounded-xl border bg-card/60" />
        ))}
      </div>
    </div>
  );
}
