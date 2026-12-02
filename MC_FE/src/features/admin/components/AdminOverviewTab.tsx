import React from 'react';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  TrendingUp,
} from 'lucide-react';
import { AdminStats, RevenueDataPoint, SystemLog } from '../types/adminTypes';

interface AdminOverviewTabProps {
  stats: AdminStats;
  chartData: RevenueDataPoint[];
  revenueYear: number;
  revenueLoading: boolean;
  revenueError: string | null;
  onRevenueYearChange: (year: number) => void;
  recentLogs: SystemLog[];
  onNavigateTab: (tab: 'users' | 'courses' | 'financials') => void;
}

export const AdminOverviewTab: React.FC<AdminOverviewTabProps> = ({
  stats,
  chartData,
  revenueYear,
  revenueLoading,
  revenueError,
  onRevenueYearChange,
  recentLogs,
  onNavigateTab,
}) => {
  const maxRevenue = Math.max(
    1,
    ...chartData.map((d) => Math.max(0, Number(d.revenue) || 0))
  );
  const maxEnrollments = Math.max(
    1,
    ...chartData.map((d) => Math.max(0, Number(d.enrollments) || 0))
  );

  const totalYearRevenue = chartData.reduce(
    (sum, d) => sum + (Number(d.revenue) || 0),
    0
  );
  const totalYearEnrollments = chartData.reduce(
    (sum, d) => sum + (Number(d.enrollments) || 0),
    0
  );

  return (
    <div className="space-y-6">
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

      {/* KPI Strip: flat 1px grid using CSS variables */}
      <section
        aria-label="Chỉ số tổng quan"
        className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-border)] overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px"
      >
        <button
          type="button"
          onClick={() => onNavigateTab('financials')}
          className="bg-[var(--admin-bg-surface)] p-5 text-left hover:bg-[var(--admin-bg-hover)] transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between text-xs font-medium text-[var(--admin-text-secondary)]">
            <span>Tổng doanh thu</span>
            <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[var(--admin-text-primary)] tracking-tight tabular-nums">
            {(stats.totalRevenue ?? 0).toLocaleString('vi-VN')}{' '}
            <span className="text-xs font-medium text-[var(--admin-text-secondary)]">VNĐ</span>
          </div>
          <div
            style={{ color: 'var(--admin-accent-emerald)' }}
            className="mt-2 flex items-center gap-1 text-xs font-medium tabular-nums"
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>+{stats.revenueGrowth ?? 0}%</span>
            <span className="text-[var(--admin-text-muted)] font-normal">so với tháng trước</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('users')}
          className="bg-[var(--admin-bg-surface)] p-5 text-left hover:bg-[var(--admin-bg-hover)] transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between text-xs font-medium text-[var(--admin-text-secondary)]">
            <span>Người dùng hoạt động</span>
            <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[var(--admin-text-primary)] tracking-tight tabular-nums">
            {(stats.totalUsers ?? 0).toLocaleString('vi-VN')}
          </div>
          <div
            style={{ color: 'var(--admin-accent-emerald)' }}
            className="mt-2 flex items-center gap-1 text-xs font-medium tabular-nums"
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>+{stats.usersGrowth ?? 0}%</span>
            <span className="text-[var(--admin-text-muted)] font-normal">tài khoản mới</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('courses')}
          className="bg-[var(--admin-bg-surface)] p-5 text-left hover:bg-[var(--admin-bg-hover)] transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between text-xs font-medium text-[var(--admin-text-secondary)]">
            <span>Tổng khóa học</span>
            <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[var(--admin-text-primary)] tracking-tight tabular-nums">
            {(stats.totalCourses ?? 0).toLocaleString('vi-VN')}
          </div>
          <div className="mt-2 text-xs text-[var(--admin-text-secondary)] tabular-nums">
            <span className="font-semibold text-[var(--admin-text-primary)]">
              {stats.totalInstructors ?? 0} giảng viên
            </span>{' '}
            đang giảng dạy
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('courses')}
          className="bg-[var(--admin-bg-surface)] p-5 text-left hover:bg-[var(--admin-bg-hover)] transition-colors cursor-pointer group"
        >
          <div
            style={{ color: 'var(--admin-accent-amber)' }}
            className="flex items-center justify-between text-xs font-medium"
          >
            <span>Khóa học chờ duyệt</span>
            <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          <div
            style={{ color: 'var(--admin-accent-amber)' }}
            className="mt-2 text-2xl font-bold tracking-tight tabular-nums"
          >
            {stats.pendingCourseApprovals ?? 0}{' '}
            <span className="text-xs font-medium text-[var(--admin-text-secondary)]">khóa</span>
          </div>
          <div className="mt-2 text-xs text-[var(--admin-text-secondary)]">
            Cần quản trị viên xem xét xuất bản
          </div>
        </button>
      </section>

      {/* Main Analytics & Recent Logs Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <section className="lg:col-span-2 p-6 rounded-2xl bg-[var(--admin-bg-surface)] border border-[var(--admin-border)] space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-[var(--admin-text-primary)] flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-blue-500" />
                <span>Doanh thu & Lượt đăng ký theo tháng</span>
              </h2>
              <p className="text-xs text-[var(--admin-text-secondary)] mt-1">
                So sánh doanh thu (cột xanh dương) và lượt đăng ký mới (đường xanh ngọc) theo từng năm.
              </p>
            </div>

            <div className="flex items-center gap-4 text-xs text-[var(--admin-text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-blue-500 inline-block" />
                Doanh thu (VNĐ)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                Lượt đăng ký
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-bg-canvas)] px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Xem năm trước"
                onClick={() => onRevenueYearChange(revenueYear - 1)}
                disabled={revenueLoading || revenueYear <= 2000}
                className="px-2.5 py-1 rounded-lg bg-[var(--admin-bg-control)] text-[var(--admin-text-primary)] hover:bg-[var(--admin-bg-control-hover)] disabled:opacity-40 cursor-pointer text-sm transition-colors"
              >
                ‹
              </button>
              <span className="text-sm font-semibold text-[var(--admin-text-primary)] min-w-[84px] text-center tabular-nums">
                Năm {revenueYear}
              </span>
              <button
                type="button"
                aria-label="Xem năm sau"
                onClick={() => onRevenueYearChange(revenueYear + 1)}
                disabled={revenueLoading || revenueYear >= new Date().getFullYear()}
                className="px-2.5 py-1 rounded-lg bg-[var(--admin-bg-control)] text-[var(--admin-text-primary)] hover:bg-[var(--admin-bg-control-hover)] disabled:opacity-40 cursor-pointer text-sm transition-colors"
              >
                ›
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--admin-text-secondary)] tabular-nums">
              {revenueLoading ? (
                <span>Đang tải dữ liệu...</span>
              ) : (
                <>
                  <span>
                    Tổng doanh thu:{' '}
                    <strong className="text-[var(--admin-text-primary)] font-semibold">
                      {totalYearRevenue.toLocaleString('vi-VN')} VNĐ
                    </strong>
                  </span>
                  <span>
                    Tổng đăng ký:{' '}
                    <strong
                      style={{ color: 'var(--admin-accent-emerald)' }}
                      className="font-semibold"
                    >
                      {totalYearEnrollments.toLocaleString('vi-VN')} lượt
                    </strong>
                  </span>
                </>
              )}
            </div>
          </div>

          {revenueError && (
            <div
              role="alert"
              style={{
                backgroundColor: 'var(--admin-accent-rose-bg)',
                color: 'var(--admin-accent-rose)',
              }}
              className="rounded-xl border border-rose-500/30 px-4 py-3 text-sm"
            >
              Không thể tải doanh thu năm {revenueYear}: {revenueError}
            </div>
          )}

          <div className="w-full overflow-x-auto">
            {chartData.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-[var(--admin-text-muted)] text-xs border border-dashed border-[var(--admin-border)] rounded-xl">
                <TrendingUp className="w-7 h-7 mb-2 opacity-60" />
                <span>Chưa có dữ liệu doanh thu trong năm này</span>
              </div>
            ) : (
              <div className="min-w-[640px] text-[var(--admin-text-secondary)]">
                <svg
                  viewBox="0 0 740 290"
                  className="w-full h-auto"
                  role="img"
                  aria-label={`Biểu đồ doanh thu và lượt đăng ký năm ${revenueYear}`}
                >
                  {Array.from({ length: 5 }, (_, i) => {
                    const y = 24 + i * 54;
                    const revValue = Math.round((maxRevenue * (4 - i)) / 4);
                    const enrollValue = Math.round((maxEnrollments * (4 - i)) / 4);
                    return (
                      <g key={`grid-${i}`}>
                        <line
                          x1="88"
                          y1={y}
                          x2="652"
                          y2={y}
                          stroke="currentColor"
                          strokeDasharray="4 4"
                          opacity="0.22"
                        />
                        <text
                          x="80"
                          y={y + 4}
                          textAnchor="end"
                          fill="currentColor"
                          fontSize="11"
                        >
                          {revValue.toLocaleString('vi-VN')}
                        </text>
                        <text
                          x="660"
                          y={y + 4}
                          textAnchor="start"
                          fill="var(--admin-accent-emerald)"
                          fontSize="11"
                        >
                          {enrollValue}
                        </text>
                      </g>
                    );
                  })}

                  {chartData.map((item, idx) => {
                    const slot = 564 / chartData.length;
                    const x = 88 + slot * idx + slot / 2;
                    const revenue = Math.max(0, Number(item.revenue) || 0);
                    const barHeight =
                      revenue > 0 ? Math.max(4, (revenue / maxRevenue) * 216) : 0;
                    const barWidth = Math.min(44, slot * 0.56);
                    return (
                      <g key={`bar-${idx}`}>
                        <rect
                          x={x - barWidth / 2}
                          y={240 - barHeight}
                          width={barWidth}
                          height={barHeight}
                          rx="4"
                          fill="#3b82f6"
                        />
                        <text
                          x={x}
                          y="264"
                          textAnchor="middle"
                          fill="currentColor"
                          fontSize="11"
                        >
                          {item.month}
                        </text>
                        <title>{`${item.month}: ${revenue.toLocaleString('vi-VN')} VNĐ · ${item.enrollments} lượt đăng ký`}</title>
                      </g>
                    );
                  })}

                  <polyline
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={chartData
                      .map((item, idx) => {
                        const x = 88 + (564 / chartData.length) * (idx + 0.5);
                        const y =
                          240 -
                          (Math.max(0, Number(item.enrollments) || 0) /
                            maxEnrollments) *
                            216;
                        return `${x},${y}`;
                      })
                      .join(' ')}
                  />
                  {chartData.map((item, idx) => {
                    const x = 88 + (564 / chartData.length) * (idx + 0.5);
                    const y =
                      240 -
                      (Math.max(0, Number(item.enrollments) || 0) /
                        maxEnrollments) *
                        216;
                    return (
                      <circle
                        key={`point-${idx}`}
                        cx={x}
                        cy={y}
                        r="4.5"
                        fill="#10b981"
                        stroke="#ffffff"
                        strokeWidth="1.5"
                      >
                        <title>{`${item.month}: ${item.enrollments} lượt đăng ký`}</title>
                      </circle>
                    );
                  })}

                  <text x="88" y="284" fill="currentColor" fontSize="10" opacity="0.8">
                    Trục trái: Doanh thu (VNĐ) · Trục phải: Lượt đăng ký
                  </text>
                </svg>
              </div>
            )}
          </div>
        </section>

        {/* Recent Audit Logs */}
        <section className="p-6 rounded-2xl bg-[var(--admin-bg-surface)] border border-[var(--admin-border)] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--admin-text-primary)] flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-500" />
              <span>Nhật ký hoạt động gần đây</span>
            </h2>
          </div>

          <div className="divide-y divide-[var(--admin-border)]">
            {recentLogs.length === 0 ? (
              <div className="py-10 text-center text-[var(--admin-text-muted)] text-xs">
                Chưa có nhật ký hoạt động nào gần đây.
              </div>
            ) : (
              recentLogs.slice(0, 6).map((log) => {
                const icon =
                  log.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  ) : log.type === 'warning' ? (
                    <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  ) : (
                    <Clock className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                  );

                return (
                  <div key={log.id} className="py-3 first:pt-0 last:pb-0 text-xs space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 font-semibold text-[var(--admin-text-primary)]">
                        {icon}
                        <span>{log.action}</span>
                      </div>
                      <span className="text-[11px] text-[var(--admin-text-muted)] tabular-nums shrink-0">
                        {log.timestamp.split(' ')[1] || log.timestamp}
                      </span>
                    </div>
                    <p className="text-[var(--admin-text-secondary)] leading-relaxed pl-6">
                      {log.details}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
