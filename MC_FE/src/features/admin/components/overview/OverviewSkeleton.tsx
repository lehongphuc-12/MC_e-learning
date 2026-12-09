import React from 'react';

export const OverviewSkeleton: React.FC = () => {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Đang tải dữ liệu tổng quan"
      className="space-y-5"
    >
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-56 rounded-lg bg-[var(--admin-bg-control)] animate-pulse" />
          <div className="h-4 w-80 max-w-full rounded-lg bg-[var(--admin-bg-control)] animate-pulse" />
        </div>
        <div className="h-8 w-36 rounded-full bg-[var(--admin-bg-control)] animate-pulse" />
      </div>

      {/* Bento Grid 12 Columns Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Row 1: 5 KPI Cards */}
        <div className="lg:col-span-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-[124px] rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-5 animate-pulse flex flex-col justify-between"
            >
              <div className="h-3.5 w-24 rounded bg-[var(--admin-bg-control)]" />
              <div className="h-7 w-32 rounded bg-[var(--admin-bg-control)]" />
              <div className="h-4 w-28 rounded bg-[var(--admin-bg-control)]" />
            </div>
          ))}
        </div>

        {/* Row 2: 8 + 4 */}
        <div className="lg:col-span-8 h-[360px] rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-6 animate-pulse" />
        <div className="lg:col-span-4 h-[360px] rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-6 animate-pulse" />

        {/* Row 3: 8 + 4 */}
        <div className="lg:col-span-8 h-[320px] rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-6 animate-pulse" />
        <div className="lg:col-span-4 h-[320px] rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-6 animate-pulse" />
      </div>
    </div>
  );
};
