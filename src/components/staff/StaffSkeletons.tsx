export function SkeletonBlock({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-lg bg-slate-200/80 ${className}`}
      aria-hidden="true"
    />
  );
}

export function PageHeaderSkeleton({ withAction = true }: { withAction?: boolean }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 pb-2">
      <div className="space-y-2">
        <SkeletonBlock className="h-7 w-52" />
        <SkeletonBlock className="h-4 w-80" />
      </div>
      {withAction && (
        <div className="flex items-center gap-2.5">
          <SkeletonBlock className="h-10 w-36 rounded-xl" />
          <SkeletonBlock className="h-10 w-40 rounded-xl" />
        </div>
      )}
    </div>
  );
}

export function OverviewSkeleton() {
  return (
    <div className="space-y-6">
      <PageHeaderSkeleton />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-5">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <SkeletonBlock className="h-5 w-40" />
              <SkeletonBlock className="h-3.5 w-60" />
            </div>
            <SkeletonBlock className="h-9 w-36 rounded-xl" />
          </div>
          <div className="h-56 flex items-end gap-3 pt-4">
            {Array.from({ length: 14 }).map((_, i) => (
              <SkeletonBlock
                key={i}
                className="flex-1 rounded-t-lg"
                // varied heights look natural
              />
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-5">
          <SkeletonBlock className="h-10 w-full rounded-full" />
          <div className="grid grid-cols-3 gap-3">
            <SkeletonBlock className="h-16 rounded-xl" />
            <SkeletonBlock className="h-16 rounded-xl" />
            <SkeletonBlock className="h-16 rounded-xl" />
          </div>
          <SkeletonBlock className="h-36 w-full rounded-xl" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-5">
          <SkeletonBlock className="h-5 w-44" />
          <div className="grid grid-cols-3 gap-4">
            <SkeletonBlock className="h-28 rounded-xl" />
            <SkeletonBlock className="h-28 rounded-xl" />
            <SkeletonBlock className="h-28 rounded-xl" />
          </div>
        </div>
        <div className="lg:col-span-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-4">
          <SkeletonBlock className="h-5 w-40" />
          <SkeletonBlock className="h-8 w-full rounded-lg" />
          <SkeletonBlock className="h-8 w-full rounded-lg" />
          <SkeletonBlock className="h-8 w-full rounded-lg" />
        </div>
      </div>

      <TableSkeleton rows={5} cols={6} />
    </div>
  );
}

export function KpiGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-3"
        >
          <SkeletonBlock className="h-3.5 w-28" />
          <SkeletonBlock className="h-8 w-16" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({
  rows = 6,
  cols = 6,
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white shadow-2xs overflow-hidden">
      <div className="border-b border-slate-200 bg-slate-50/90 px-5 py-3.5 flex gap-4">
        {Array.from({ length: cols }).map((_, i) => (
          <SkeletonBlock key={i} className="h-3.5 flex-1 max-w-[120px]" />
        ))}
      </div>
      <div className="divide-y divide-slate-100">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="px-5 py-4 flex items-center gap-4">
            {Array.from({ length: cols }).map((_, c) => (
              <SkeletonBlock
                key={c}
                className={`h-4 flex-1 ${c === 0 ? "max-w-[96px]" : ""}`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CardListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs flex items-center justify-between gap-6"
        >
          <div className="space-y-2.5 flex-1">
            <div className="flex gap-2">
              <SkeletonBlock className="h-6 w-24 rounded-full" />
              <SkeletonBlock className="h-6 w-32 rounded-full" />
            </div>
            <SkeletonBlock className="h-4 w-72" />
            <SkeletonBlock className="h-3.5 w-52" />
          </div>
          <div className="flex gap-2.5">
            <SkeletonBlock className="h-10 w-24 rounded-xl" />
            <SkeletonBlock className="h-10 w-24 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function DetailLayoutSkeleton() {
  return (
    <div className="space-y-6">
      <PageHeaderSkeleton withAction={false} />
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs grid sm:grid-cols-2 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <SkeletonBlock className="h-3 w-20" />
                <SkeletonBlock className="h-5 w-44" />
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-4">
            <SkeletonBlock className="h-5 w-36" />
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <SkeletonBlock key={i} className="h-10 rounded-xl" />
              ))}
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-4">
          <SkeletonBlock className="h-5 w-32" />
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonBlock key={i} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
