// Rustige wireframe-placeholders (shimmer in het kleurenpalet van de site). Geen hooks: bruikbaar in loading.jsx en Suspense.

export function Skeleton({ className = "" }) {
  return <div aria-hidden="true" className={`skeleton rounded-md ${className}`} />
}

export function SkeletonText({ lines = 3, className = "" }) {
  return (
    <div aria-hidden="true" className={`space-y-2.5 ${className}`}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={`h-3.5 ${i === lines - 1 && lines > 1 ? "w-2/3" : "w-full"}`} />
      ))}
    </div>
  )
}

export function SkeletonCard({ className = "" }) {
  return (
    <div aria-hidden="true" className={`rounded-xl border border-border bg-card p-5 ${className}`}>
      <Skeleton className="mb-4 h-10 w-10 rounded-full" />
      <Skeleton className="mb-3 h-5 w-2/3" />
      <SkeletonText lines={2} />
    </div>
  )
}

export function SkeletonTable({ rows = 6, cols = 4, className = "" }) {
  return (
    <div aria-hidden="true" className={`overflow-hidden rounded-xl border border-border bg-card ${className}`}>
      <div className="grid gap-4 border-b border-border px-4 py-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {Array.from({ length: cols }, (_, c) => <Skeleton key={c} className="h-3.5 w-1/2" />)}
      </div>
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="grid gap-4 border-b border-border px-4 py-3.5 last:border-b-0" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }, (_, c) => <Skeleton key={c} className={`h-4 ${c === 0 ? "w-4/5" : "w-3/5"}`} />)}
        </div>
      ))}
    </div>
  )
}

export function SkeletonForm({ fields = 4, className = "" }) {
  return (
    <div aria-hidden="true" className={`space-y-4 rounded-xl border border-border bg-card p-5 ${className}`}>
      {Array.from({ length: fields }, (_, i) => (
        <div key={i}>
          <Skeleton className="mb-2 h-3 w-24" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
      ))}
      <Skeleton className="h-10 w-36 rounded-lg" />
    </div>
  )
}

/** Hele pagina: kop + kaarten, voor publieke routes. */
export function PageSkeleton({ cards = 6 }) {
  return (
    <div role="status" aria-label="Laden" data-page-skeleton="" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <Skeleton className="mx-auto mb-3 h-8 w-64 max-w-full" />
      <Skeleton className="mx-auto mb-10 h-4 w-96 max-w-full" />
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: cards }, (_, i) => <SkeletonCard key={i} />)}
      </div>
      <span className="sr-only">Laden…</span>
    </div>
  )
}

/** Homepage: hero, merkenrij, reparatiekiezer en een rij kaarten. */
export function HomeSkeleton() {
  return (
    <div role="status" aria-label="Laden">
      <div className="bg-gradient-to-b from-brand-tint to-background px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl items-center gap-10 md:grid-cols-2">
          <div>
            <Skeleton className="mb-4 h-3 w-40" />
            <Skeleton className="mb-3 h-10 w-full max-w-md" />
            <Skeleton className="mb-6 h-10 w-2/3 max-w-sm" />
            <SkeletonText lines={2} className="mb-7 max-w-lg" />
            <div className="flex gap-3">
              <Skeleton className="h-12 w-40 rounded-lg" />
              <Skeleton className="h-12 w-40 rounded-lg" />
            </div>
          </div>
          <Skeleton className="mx-auto h-72 w-full max-w-xs rounded-3xl" />
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl gap-6 overflow-hidden px-4 py-8 sm:px-6 lg:px-8">
        {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-10 w-28 shrink-0" />)}
      </div>
      <SelectorSkeleton />
      <span className="sr-only">Laden…</span>
    </div>
  )
}

/** Reparatiekiezer (stap 1 met merken). */
export function SelectorSkeleton() {
  return (
    <section aria-hidden="true" className="border-y border-border bg-card py-12">
      <div className="mx-auto max-w-6xl px-4">
        <Skeleton className="mx-auto mb-2 h-8 w-56" />
        <Skeleton className="mx-auto mb-8 h-4 w-40" />
        <div className="grid items-start gap-6 lg:grid-cols-3">
          <div className="rounded-xl border border-border p-6 lg:col-span-2">
            <Skeleton className="mb-6 h-12 w-full max-w-xl rounded-lg" />
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
            </div>
          </div>
          <div className="rounded-xl border border-border p-6">
            <Skeleton className="mb-4 h-5 w-32" />
            <SkeletonText lines={3} />
          </div>
        </div>
      </div>
    </section>
  )
}

/** Admin-pagina's: kopkaart, navigatiebalk en een tabel. */
export function AdminSkeleton() {
  return (
    <div role="status" aria-label="Laden" className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 rounded-xl border border-border bg-card p-5 sm:p-6">
        <Skeleton className="mb-3 h-8 w-56" />
        <Skeleton className="h-4 w-40" />
      </div>
      <Skeleton className="mb-6 h-14 w-full rounded-xl" />
      <SkeletonTable rows={7} cols={5} />
      <span className="sr-only">Laden…</span>
    </div>
  )
}

/** Rijen in de meldingen-popover. */
export function NotificationSkeleton({ rows = 4 }) {
  return (
    <ul aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="flex items-start gap-3 border-b border-border px-4 py-3 last:border-b-0">
          <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1">
            <Skeleton className="mb-2 h-3.5 w-1/2" />
            <Skeleton className="h-3 w-4/5" />
          </div>
        </li>
      ))}
    </ul>
  )
}
