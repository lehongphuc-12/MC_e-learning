import React from 'react';
import { ArrowRight, BookOpen, Clock, TrendingDown, TrendingUp } from 'lucide-react';
import { AdminStats } from '../../types/adminTypes';

interface KpiBentoRowProps {
  stats: AdminStats;
  onNavigateTab: (tab: 'users' | 'courses' | 'financials') => void;
  onFocusTrafficChart?: () => void;
}

interface MiniAreaSparklineProps {
  data: number[];
  strokeColor: string;
  gradientId: string;
}

const MiniAreaSparkline: React.FC<MiniAreaSparklineProps> = ({
  data,
  strokeColor,
  gradientId,
}) => {
  const safeData = data.length >= 2 ? data : [0, 0, 0, 0, 0, 0, 0];
  const width = 64;
  const height = 32;
  const padX = 2;
  const padY = 3;
  const max = Math.max(...safeData);
  const min = Math.min(...safeData);
  const range = max - min;

  const points = safeData.map((val, idx) => {
    const x = padX + (idx / Math.max(1, safeData.length - 1)) * (width - padX * 2);
    const normalized = range === 0 ? (val > 0 ? 0.5 : 0.12) : (val - min) / range;
    const y = height - padY - normalized * (height - padY * 2);
    return { x, y };
  });

  const linePath = points.reduce((acc, pt, idx) => {
    if (idx === 0) return `M ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`;
    const prev = points[idx - 1];
    const cx = ((prev.x + pt.x) / 2).toFixed(2);
    return `${acc} C ${cx} ${prev.y.toFixed(2)}, ${cx} ${pt.y.toFixed(2)}, ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`;
  }, '');

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(2)} ${height} L ${points[0].x.toFixed(2)} ${height} Z`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="w-16 h-8 shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.32" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradientId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

const GrowthBadge: React.FC<{ value: number }> = ({ value }) => {
  const rounded = Number.isFinite(value) ? Number(value.toFixed(1)) : 0;
  const isPositive = rounded > 0;
  const isNegative = rounded < 0;

  return (
    <span
      className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap shrink-0 ${
        isPositive
          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
          : isNegative
            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
            : 'bg-slate-500/10 text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
      }`}
    >
      {isPositive ? (
        <TrendingUp className="w-3 h-3 shrink-0" />
      ) : isNegative ? (
        <TrendingDown className="w-3 h-3 shrink-0" />
      ) : null}
      <span>{isPositive ? `+${rounded}%` : `${rounded}%`}</span>
    </span>
  );
};

export const KpiBentoRow: React.FC<KpiBentoRowProps> = ({
  stats,
  onNavigateTab,
  onFocusTrafficChart,
}) => {
  const pendingCount = stats.pendingCourseApprovals ?? 0;
  const totalVisits = stats.trafficStats?.totalVisits ?? 0;
  const todayVisits = stats.trafficStats?.todayVisits ?? 0;
  const trafficSparkData = (stats.trafficStats?.dailyTraffic ?? []).map((d) => d.visits);

  return (
    <div className="lg:col-span-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 items-stretch">
      {/* 1. Tổng doanh thu */}
      <button
        type="button"
        onClick={() => onNavigateTab('financials')}
        className="h-full rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-5 text-left hover:bg-[var(--admin-bg-hover)] hover:border-blue-500/30 transition-all cursor-pointer group flex flex-col justify-between min-h-[124px]"
      >
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--admin-text-secondary)]">
          <span className="truncate">Tổng doanh thu</span>
          <GrowthBadge value={stats.revenueGrowth ?? 0} />
        </div>

        <div className="mt-2 text-2xl font-bold text-[var(--admin-text-primary)] tracking-tight tabular-nums whitespace-nowrap">
          {(stats.totalRevenue ?? 0).toLocaleString('vi-VN')}{' '}
          <span className="text-xs font-medium text-[var(--admin-text-secondary)]">VNĐ</span>
        </div>

        <div className="mt-3 flex items-end justify-between gap-2">
          <span className="text-xs text-[var(--admin-text-secondary)] whitespace-nowrap">
            So với tháng trước
          </span>
          <MiniAreaSparkline
            data={stats.kpiTrends?.revenue7Days ?? []}
            strokeColor="#3B82F6"
            gradientId="kpi-sparkline-revenue"
          />
        </div>
      </button>

      {/* 2. Người dùng hoạt động */}
      <button
        type="button"
        onClick={() => onNavigateTab('users')}
        className="h-full rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-5 text-left hover:bg-[var(--admin-bg-hover)] hover:border-emerald-500/30 transition-all cursor-pointer group flex flex-col justify-between min-h-[124px]"
      >
        <div className="flex items-center justify-between text-xs font-medium text-[var(--admin-text-secondary)]">
          <span>Người dùng hoạt động</span>
          <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-emerald-500 shrink-0" />
        </div>

        <div className="mt-2">
          <span className="text-2xl font-bold text-[var(--admin-text-primary)] tracking-tight tabular-nums">
            {(stats.totalUsers ?? 0).toLocaleString('vi-VN')}
          </span>
        </div>

        <div className="mt-3 flex items-end justify-between gap-2">
          <span className="text-xs text-[var(--admin-text-secondary)] tabular-nums leading-snug">
            <strong className="font-semibold text-[var(--admin-text-primary)]">
              {stats.totalInstructors ?? 0}
            </strong>{' '}
            giảng viên ·{' '}
            <strong className="font-semibold text-[var(--admin-text-primary)]">
              {stats.activeStudents ?? 0}
            </strong>{' '}
            học viên
          </span>
          <MiniAreaSparkline
            data={stats.kpiTrends?.enrollments7Days ?? []}
            strokeColor="#10B981"
            gradientId="kpi-sparkline-users"
          />
        </div>
      </button>

      {/* 3. Lượng truy cập */}
      <button
        type="button"
        onClick={onFocusTrafficChart}
        className="h-full rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-5 text-left hover:bg-[var(--admin-bg-hover)] hover:border-violet-500/30 transition-all cursor-pointer group flex flex-col justify-between min-h-[124px]"
      >
        <div className="flex items-center justify-between text-xs font-medium text-[var(--admin-text-secondary)]">
          <span>Lượng truy cập</span>
          <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-violet-500 shrink-0" />
        </div>

        <div className="mt-2 text-2xl font-bold text-[var(--admin-text-primary)] tracking-tight tabular-nums">
          {totalVisits.toLocaleString('vi-VN')}
        </div>

        <div className="mt-3 flex items-end justify-between gap-2">
          <span
            style={{ color: 'var(--admin-accent-emerald)' }}
            className="text-xs font-semibold tabular-nums whitespace-nowrap"
          >
            +{todayVisits.toLocaleString('vi-VN')} hôm nay
          </span>
          <MiniAreaSparkline
            data={trafficSparkData}
            strokeColor="#8B5CF6"
            gradientId="kpi-sparkline-traffic"
          />
        </div>
      </button>

      {/* 4. Tổng khóa học */}
      <button
        type="button"
        onClick={() => onNavigateTab('courses')}
        className="h-full rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-5 text-left hover:bg-[var(--admin-bg-hover)] hover:border-indigo-500/30 transition-all cursor-pointer group flex flex-col justify-between min-h-[124px]"
      >
        <div className="flex items-center justify-between text-xs font-medium text-[var(--admin-text-secondary)]">
          <span>Tổng khóa học</span>
          <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-indigo-500 shrink-0" />
        </div>

        <div className="mt-2 flex items-center justify-between gap-3">
          <span className="text-2xl font-bold text-[var(--admin-text-primary)] tracking-tight tabular-nums">
            {(stats.totalCourses ?? 0).toLocaleString('vi-VN')}
          </span>
          <span className="w-9 h-9 rounded-xl bg-[var(--admin-bg-control)] border border-[var(--admin-border)] flex items-center justify-center text-[var(--admin-text-secondary)] shrink-0">
            <BookOpen className="w-4 h-4" />
          </span>
        </div>

        <div className="mt-3 text-xs text-[var(--admin-text-secondary)] tabular-nums">
          <span className="font-semibold text-[var(--admin-text-primary)]">
            {stats.totalInstructors ?? 0} giảng viên
          </span>{' '}
          đang giảng dạy
        </div>
      </button>

      {/* 5. Khóa học chờ duyệt */}
      <button
        type="button"
        onClick={() => onNavigateTab('courses')}
        className="h-full rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-5 text-left hover:bg-[var(--admin-bg-hover)] hover:border-amber-500/30 transition-all cursor-pointer group flex flex-col justify-between min-h-[124px]"
      >
        <div
          style={{ color: 'var(--admin-accent-amber)' }}
          className="flex items-center justify-between text-xs font-medium"
        >
          <span>Khóa học chờ duyệt</span>
          <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
        </div>

        <div className="mt-2 flex items-center justify-between gap-2">
          <div
            style={{ color: 'var(--admin-accent-amber)' }}
            className="text-2xl font-bold tracking-tight tabular-nums"
          >
            {pendingCount}{' '}
            <span className="text-xs font-medium text-[var(--admin-text-secondary)]">khóa</span>
          </div>
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap shrink-0 ${
              pendingCount > 0
                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/25'
                : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
            }`}
          >
            <Clock className="w-3 h-3 shrink-0" />
            {pendingCount > 0 ? 'Cần duyệt' : 'Ổn định'}
          </span>
        </div>

        <div className="mt-3 text-xs text-[var(--admin-text-secondary)]">
          Cần quản trị viên xem xét xuất bản
        </div>
      </button>
    </div>
  );
};
