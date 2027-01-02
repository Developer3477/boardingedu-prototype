/** Loading placeholder that keeps the page's shape, so nothing jumps. */
export function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-4" aria-busy="true">
      <p className="sr-only" role="status">
        Loading
      </p>
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="border border-sand bg-white p-5">
          <div className="h-4 w-1/3 animate-pulse rounded bg-sand" />
          <div className="mt-3 h-3 w-2/3 animate-pulse rounded bg-sand" />
          <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-sand" />
        </div>
      ))}
    </div>
  )
}
