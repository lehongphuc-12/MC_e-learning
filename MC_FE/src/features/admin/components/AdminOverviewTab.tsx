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
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Tổng quan hệ thống
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Theo dõi doanh thu nền tảng, tăng trưởng học viên và các khóa học chờ duyệt.
          </p>
        </div>

        <span className="inline-flex items-center self-start sm:self-auto px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          <span className="w-2 h-2 rounded-full bg-emerald-400 mr-2" />
          Hệ thống ổn định
        </span>
      </div>

      {/* KPI Strip: flat 1px grid, typographic hierarchy, accessible actions */}
      <section
        aria-label="Chỉ số tổng quan"
        className="admin-kpi-strip rounded-2xl border border-slate-800 bg-slate-800 overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px"
      >
        {/* Total Revenue */}
        <button
          type="button"
          onClick={() => onNavigateTab('financials')}
          className="bg-slate-900 p-5 text-left hover:bg-slate-800/40 transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Tổng doanh thu</span>
            <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white tracking-tight tabular-nums">
            {(stats.totalRevenue ?? 0).toLocaleString('vi-VN')}{' '}
            <span className="text-xs font-medium text-slate-400">VNĐ</span>
          </div>
          <div className="mt-2 flex items-center gap-1 text-xs text-emerald-400 font-medium tabular-nums">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>+{stats.revenueGrowth ?? 0}%</span>
            <span className="text-slate-500 font-normal">so với tháng trước</span>
          </div>
        </button>

        {/* Active Users */}
        <button
          type="button"
          onClick={() => onNavigateTab('users')}
          className="bg-slate-900 p-5 text-left hover:bg-slate-800/40 transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Người dùng hoạt động</span>
            <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white tracking-tight tabular-nums">
            {(stats.totalUsers ?? 0).toLocaleString('vi-VN')}
          </div>
          <div className="mt-2 flex items-center gap-1 text-xs text-emerald-400 font-medium tabular-nums">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>+{stats.usersGrowth ?? 0}%</span>
            <span className="text-slate-500 font-normal">tài khoản mới</span>
          </div>
        </button>

        {/* Total Courses */}
        <button
          type="button"
          onClick={() => onNavigateTab('courses')}
          className="bg-slate-900 p-5 text-left hover:bg-slate-800/40 transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Tổng khóa học</span>
            <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white tracking-tight tabular-nums">
            {(stats.totalCourses ?? 0).toLocaleString('vi-VN')}
          </div>
          <div className="mt-2 text-xs text-slate-400 tabular-nums">
            <span className="font-semibold text-slate-300">
              {stats.totalInstructors ?? 0} giảng viên
            </span>{' '}
            đang giảng dạy
          </div>
        </button>

        {/* Pending Approvals */}
        <button
          type="button"
          onClick={() => onNavigateTab('courses')}
          className="bg-slate-900 p-5 text-left hover:bg-slate-800/40 transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between text-xs font-medium text-amber-400">
            <span>Khóa học chờ duyệt</span>
            <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-400 tracking-tight tabular-nums">
            {stats.pendingCourseApprovals ?? 0}{' '}
            <span className="text-xs font-medium text-slate-400">khóa</span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            Cần quản trị viên xem xét xuất bản
          </div>
        </button>
      </section>

      {/* Main Analytics & Recent Logs Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Revenue & Enrollment Chart */}
        <section className="lg:col-span-2 p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-blue-400" />
                <span>Doanh thu & Lượt đăng ký theo tháng</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                So sánh doanh thu (cột xanh dương) và lượt đăng ký mới (đường xanh ngọc) theo từng năm.
              </p>
            </div>

            <div className="flex items-center gap-4 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-blue-500 inline-block" />
                Doanh thu (VNĐ)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" />
                Lượt đăng ký
              </span>
            </div>
          </div>

          {/* Year Switcher & Annual Totals */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/50 px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Xem năm trước"
                onClick={() => onRevenueYearChange(revenueYear - 1)}
                disabled={revenueLoading || revenueYear <= 2000}
                className="px-2.5 py-1 rounded-lg bg-slate-800 text-white hover:bg-slate-700 disabled:opacity-40 cursor-pointer text-sm"
              >
                ‹
              </button>
              <span className="text-sm font-semibold text-white min-w-[84px] text-center tabular-nums">
                Năm {revenueYear}
              </span>
              <button
                type="button"
                aria-label="Xem năm sau"
                onClick={() => onRevenueYearChange(revenueYear + 1)}
                disabled={revenueLoading || revenueYear >= new Date().getFullYear()}
                className="px-2.5 py-1 rounded-lg bg-slate-800 text-white hover:bg-slate-700 disabled:opacity-40 cursor-pointer text-sm"
              >
                ›
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 tabular-nums">
              {revenueLoading ? (
                <span>Đang tải dữ liệu...</span>
              ) : (
                <>
                  <span>
                    Tổng doanh thu:{' '}
                    <strong className="text-white font-semibold">
                      {totalYearRevenue.toLocaleString('vi-VN')} VNĐ
                    </strong>
                  </span>
                  <span>
                    Tổng đăng ký:{' '}
                    <strong className="text-emerald-400 font-semibold">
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
              className="rounded-xl border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-sm text-rose-300"
            >
              Không thể tải doanh thu năm {revenueYear}: {revenueError}
            </div>
          )}

          {/* Dual-axis SVG Chart */}
          <div className="w-full overflow-x-auto">
            {chartData.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-slate-500 text-xs border border-dashed border-slate-800 rounded-xl">
                <TrendingUp className="w-7 h-7 text-slate-500 mb-2 opacity-60" />
                <span>Chưa có dữ liệu doanh thu trong năm này</span>
              </div>
            ) : (
              <div className="min-w-[640px] text-slate-400">
                <svg
                  viewBox="0 0 740 290"
                  className="w-full h-auto"
                  role="img"
                  aria-label={`Biểu đồ doanh thu và lượt đăng ký năm ${revenueYear}`}
                >
                  {/* Gridlines + Left Y-axis (Revenue) + Right Y-axis (Enrollments) */}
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
                          fill="#10b981"
                          fontSize="11"
                        >
                          {enrollValue}
                        </text>
                      </g>
                    );
                  })}

                  {/* Revenue Bars */}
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

                  {/* Enrollments Line */}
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
        <section className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-400" />
              <span>Nhật ký hoạt động gần đây</span>
            </h2>
          </div>

          <div className="divide-y divide-slate-800">
            {recentLogs.length === 0 ? (
              <div className="py-10 text-center text-slate-500 text-xs">
                Chưa có nhật ký hoạt động nào gần đây.
              </div>
            ) : (
              recentLogs.slice(0, 6).map((log) => {
                const icon =
                  log.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : log.type === 'warning' ? (
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  ) : (
                    <Clock className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  );

                return (
                  <div key={log.id} className="py-3 first:pt-0 last:pb-0 text-xs space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 font-semibold text-slate-200">
                        {icon}
                        <span>{log.action}</span>
                      </div>
                      <span className="text-[11px] text-slate-500 tabular-nums shrink-0">
                        {log.timestamp.split(' ')[1] || log.timestamp}
                      </span>
                    </div>
                    <p className="text-slate-400 leading-relaxed pl-6">{log.details}</p>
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
