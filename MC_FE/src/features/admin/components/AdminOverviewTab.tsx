import React, { useState } from 'react';
import { AdminStats, RevenueDataPoint, SystemLog } from '../types/adminTypes';
import { KpiBentoRow } from './overview/KpiBentoRow';
import {
  MainChartMode,
  RevenueEnrollmentChartCard,
} from './overview/RevenueEnrollmentChartCard';
import { CategoryDonutCard } from './overview/CategoryDonutCard';
import { TopCoursesCard } from './overview/TopCoursesCard';
import { RecentLogsCard } from './overview/RecentLogsCard';
import { OverviewSkeleton } from './overview/OverviewSkeleton';

interface AdminOverviewTabProps {
  stats: AdminStats;
  chartData: RevenueDataPoint[];
  revenueYear: number;
  revenueLoading: boolean;
  revenueError: string | null;
  onRevenueYearChange: (year: number) => void;
  trafficWeekStart: Date;
  trafficLoading: boolean;
  onTrafficWeekChange: (weekStart: Date) => void;
  recentLogs: SystemLog[];
  onNavigateTab: (tab: 'users' | 'courses' | 'financials') => void;
  isLoading?: boolean;
}

export const AdminOverviewTab: React.FC<AdminOverviewTabProps> = ({
  stats,
  chartData,
  revenueYear,
  revenueLoading,
  revenueError,
  onRevenueYearChange,
  trafficWeekStart,
  trafficLoading,
  onTrafficWeekChange,
  recentLogs,
  onNavigateTab,
  isLoading = false,
}) => {
  const [chartMode, setChartMode] = useState<MainChartMode>('revenue');

  if (isLoading) {
    return <OverviewSkeleton />;
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--admin-text-primary)] tracking-tight">
            Tổng quan hệ thống
          </h1>
          <p className="text-sm text-[var(--admin-text-secondary)] mt-1">
            Theo dõi doanh thu nền tảng, tăng trưởng học viên và các khóa học chờ duyệt.
          </p>
        </div>

        <span
          style={{
            backgroundColor: 'var(--admin-accent-emerald-bg)',
            color: 'var(--admin-accent-emerald)',
          }}
          className="inline-flex items-center self-start sm:self-auto px-3 py-1.5 rounded-full text-xs font-semibold border border-emerald-500/20"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-500 mr-2" />
          Hệ thống ổn định
        </span>
      </div>

      {/* Bento Grid 12 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Hàng 1: 5 Thẻ KPI (xl:grid-cols-5) */}
        <KpiBentoRow
          stats={stats}
          onNavigateTab={onNavigateTab}
          onFocusTrafficChart={() => setChartMode('traffic')}
        />

        {/* Hàng 2: Biểu đồ chính (8) & Phân bổ danh mục (4) */}
        <RevenueEnrollmentChartCard
          chartData={chartData}
          revenueYear={revenueYear}
          revenueLoading={revenueLoading}
          revenueError={revenueError}
          onRevenueYearChange={onRevenueYearChange}
          trafficStats={
            stats.trafficStats ?? { totalVisits: 0, todayVisits: 0, dailyTraffic: [] }
          }
          trafficWeekStart={trafficWeekStart}
          trafficLoading={trafficLoading}
          onTrafficWeekChange={onTrafficWeekChange}
          chartMode={chartMode}
          onChartModeChange={setChartMode}
        />
        <CategoryDonutCard
          categories={stats.coursesByCategory ?? []}
          totalCourses={stats.totalCourses ?? 0}
        />

        {/* Hàng 3: Top khóa học nổi bật (7) & Nhật ký hoạt động gần đây (5) */}
        <TopCoursesCard courses={stats.topCourses ?? []} />
        <RecentLogsCard recentLogs={recentLogs} />
      </div>
    </div>
  );
};
