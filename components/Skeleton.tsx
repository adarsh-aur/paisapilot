export function CardSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading content"
      className="space-y-3 rounded-2xl border border-edge bg-film p-5 shadow-xs"
    >
      <div className="h-5 w-44 animate-pulse rounded-lg bg-subtle" />
      <div className="h-4 w-72 max-w-full animate-pulse rounded-lg bg-subtle" />
      <div className="space-y-2 pt-2">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-12 w-full animate-pulse rounded-xl bg-subtle" />
        ))}
      </div>
    </div>
  );
}
