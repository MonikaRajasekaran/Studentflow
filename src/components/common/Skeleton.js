"use client";

export function Skeleton({ className, ...props }) {
  return (
    <div
      className={`animate-pulse rounded-md bg-slate-200/60 ${className}`}
      {...props}
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div className="container max-w-6xl pb-20 animate-in fade-in duration-500">
      <header className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-8">
        <div className="flex-1 space-y-4">
          <Skeleton className="h-6 w-32 rounded-full" />
          <Skeleton className="h-12 w-64" />
          <Skeleton className="h-4 w-96" />
        </div>
        <Skeleton className="h-32 w-64 rounded-[2.5rem]" />
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-12">
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <Skeleton className="h-10 w-48 rounded-xl" />
              <Skeleton className="h-8 w-32 rounded-full" />
            </div>
            <div className="space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-32 w-full rounded-[2rem]" />
              ))}
            </div>
          </div>
        </div>
        <div className="lg:col-span-4 space-y-12">
          <Skeleton className="h-[400px] w-full rounded-[3rem]" />
          <Skeleton className="h-64 w-full rounded-[3rem]" />
        </div>
      </div>
    </div>
  );
}
