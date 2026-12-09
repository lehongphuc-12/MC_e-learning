import React, { useState } from 'react';
import { Activity, TrendingUp } from 'lucide-react';
import { RevenueDataPoint, TrafficStats } from '../../types/adminTypes';
import { WeekPickerPopover } from './WeekPickerPopover';

export type MainChartMode = 'revenue' | 'traffic';

interface RevenueEnrollmentChartCardProps {
  chartData: RevenueDataPoint[];
  revenueYear: number;
  revenueLoading: boolean;
  revenueError: string | null;
  onRevenueYearChange: (year: number) => void;
  trafficStats: TrafficStats;
  trafficWeekStart: Date;
  trafficLoading: boolean;
  onTrafficWeekChange: (weekStart: Date) => void;
  chartMode: MainChartMode;
  onChartModeChange: (mode: MainChartMode) => void;
}

function roundedTopBarPath(x: number, y: number, w: number, h: number, r: number): string {
  if (h <= 0) return '';
  const radius = Math.min(r, w / 2, h);
  return [
    `M ${x} ${y + h}`,
    `L ${x} ${y + radius}`,
    `Q ${x} ${y} ${x + radius} ${y}`,
    `L ${x + w - radius} ${y}`,
    `Q ${x + w} ${y} ${x + w} ${y + radius}`,
    `L ${x + w} ${y + h}`,
    'Z',
  ].join(' ');
}

function buildSmoothAreaPaths(points: { x: number; y: number }[], baselineY: number) {
  if (points.length === 0) return { linePath: '', areaPath: '' };
  const linePath = points.reduce((acc, pt, idx) => {
    if (idx === 0) return `M ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`;
    const prev = points[idx - 1];
    const cx = ((prev.x + pt.x) / 2).toFixed(2);
    return `${acc} C ${cx} ${prev.y.toFixed(2)}, ${cx} ${pt.y.toFixed(2)}, ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`;
  }, '');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(2)} ${baselineY.toFixed(2)} L ${points[0].x.toFixed(2)} ${baselineY.toFixed(2)} Z`;
  return { linePath, areaPath };
}

export const RevenueEnrollmentChartCard: React.FC<RevenueEnrollmentChartCardProps> = ({
  chartData,
  revenueYear,
  revenueLoading,
  revenueError,
  onRevenueYearChange,
  trafficStats,
  trafficWeekStart,
  trafficLoading,
  onTrafficWeekChange,
  chartMode,
  onChartModeChange,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [hoveredTrafficIdx, setHoveredTrafficIdx] = useState<number | null>(null);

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

  const hoveredItem = hoveredIdx !== null ? chartData[hoveredIdx] ?? null : null;
  const hoveredXPercent =
    hoveredIdx !== null && chartData.length > 0
      ? ((hoveredIdx + 0.5) / chartData.length) * 100
      : 50;

  // Traffic Area Chart metrics
  const dailyTraffic = trafficStats.dailyTraffic ?? [];
  const rawMaxTraffic = Math.max(10, ...dailyTraffic.map((d) => Math.max(0, d.visits || 0)));
  const trafficAxisMax = Math.ceil(rawMaxTraffic / 50) * 50 || 50;
  const total7DaysVisits = dailyTraffic.reduce((sum, d) => sum + (d.visits || 0), 0);
  const avgDailyVisits =
    dailyTraffic.length > 0 ? Math.round(total7DaysVisits / dailyTraffic.length) : 0;

  const trafficLeft = 56;
  const trafficRight = 708;
  const trafficTop = 26;
  const trafficBottom = 232;
  const trafficHeight = trafficBottom - trafficTop;

  const trafficPoints = dailyTraffic.map((item, idx) => {
    const x =
      dailyTraffic.length <= 1
        ? (trafficLeft + trafficRight) / 2
        : trafficLeft + (idx / (dailyTraffic.length - 1)) * (trafficRight - trafficLeft);
    const y = trafficBottom - (Math.max(0, item.visits || 0) / trafficAxisMax) * trafficHeight;
    return { x, y, ...item };
  });

  const { linePath: trafficLinePath, areaPath: trafficAreaPath } = buildSmoothAreaPaths(
    trafficPoints,
    trafficBottom
  );
  const hoveredTrafficItem =
    hoveredTrafficIdx !== null ? trafficPoints[hoveredTrafficIdx] ?? null : null;

  return (
    <section className="lg:col-span-8 h-full p-6 rounded-2xl bg-[var(--admin-bg-surface)] border border-[var(--admin-border)] flex flex-col justify-between gap-4">
      <div className="space-y-4">
        {/* Header + Mode Switcher */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-[var(--admin-text-primary)] flex items-center gap-2">
              {chartMode === 'revenue' ? (
                <TrendingUp className="w-4 h-4 text-blue-500" />
              ) : (
                <Activity className="w-4 h-4 text-violet-500" />
              )}
              <span>
                {chartMode === 'revenue'
                  ? 'Doanh thu & Lượt đăng ký theo tháng'
                  : 'Lượng truy cập theo ngày'}
              </span>
            </h2>
            <p className="text-xs text-[var(--admin-text-secondary)] mt-1">
              {chartMode === 'revenue'
                ? 'So sánh doanh thu (cột xanh dương) và lượt đăng ký mới (đường xanh ngọc) theo từng năm.'
                : 'Theo dõi xu hướng lượt truy cập nền tảng trong 7 ngày gần nhất.'}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Chế độ biểu đồ"
            className="inline-flex items-center p-1 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-bg-canvas)]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={chartMode === 'revenue'}
              onClick={() => onChartModeChange('revenue')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                chartMode === 'revenue'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-[var(--admin-text-secondary)] hover:text-[var(--admin-text-primary)]'
              }`}
            >
              Doanh thu & Đăng ký
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={chartMode === 'traffic'}
              onClick={() => onChartModeChange('traffic')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                chartMode === 'traffic'
                  ? 'bg-violet-600 text-white shadow-xs'
                  : 'text-[var(--admin-text-secondary)] hover:text-[var(--admin-text-primary)]'
              }`}
            >
              Lượng truy cập theo ngày
            </button>
          </div>
        </div>

        {/* Sub-toolbar */}
        {chartMode === 'revenue' ? (
          <>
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
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-xs bg-blue-500 inline-block" />
                      Tổng doanh thu:{' '}
                      <strong className="text-[var(--admin-text-primary)] font-semibold">
                        {totalYearRevenue.toLocaleString('vi-VN')} VNĐ
                      </strong>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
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
          </>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-bg-canvas)] px-3.5 py-2">
            <WeekPickerPopover
              selectedWeekStart={trafficWeekStart}
              onSelectWeek={onTrafficWeekChange}
              disabled={trafficLoading}
            />

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--admin-text-secondary)] tabular-nums">
              {trafficLoading ? (
                <span>Đang tải dữ liệu tuần...</span>
              ) : (
                <>
                  <span>
                    Tổng truy cập:{' '}
                    <strong className="text-[var(--admin-text-primary)] font-semibold">
                      {total7DaysVisits.toLocaleString('vi-VN')} lượt
                    </strong>
                  </span>
                  <span>
                    Trung bình (7 ngày):{' '}
                    <strong className="text-violet-400 font-semibold">
                      {avgDailyVisits.toLocaleString('vi-VN')} lượt/ngày
                    </strong>
                  </span>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Chart Area */}
      <div className="w-full overflow-x-auto relative">
        {chartMode === 'revenue' ? (
          revenueLoading ? (
            <div className="h-[250px] rounded-xl bg-[var(--admin-bg-control)]/40 animate-pulse" />
          ) : chartData.length === 0 ? (
            <div className="h-[250px] flex flex-col items-center justify-center text-[var(--admin-text-muted)] text-xs border border-dashed border-[var(--admin-border)] rounded-xl">
              <TrendingUp className="w-7 h-7 mb-2 opacity-60" />
              <span>Chưa có dữ liệu doanh thu trong năm này</span>
            </div>
          ) : (
            <div className="min-w-[600px] text-[var(--admin-text-secondary)] relative">
              {/* Custom Frosted-Glass Tooltip */}
              {hoveredItem && hoveredIdx !== null && (
                <div
                  className="pointer-events-none absolute top-2 z-20 -translate-x-1/2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)]/85 backdrop-blur-md px-3.5 py-2.5 shadow-lg text-xs space-y-1 min-w-[170px] transition-all duration-150"
                  style={{
                    left: `${Math.min(84, Math.max(18, hoveredXPercent))}%`,
                  }}
                >
                  <div className="font-bold text-[var(--admin-text-primary)]">
                    {hoveredItem.month}
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-[var(--admin-text-secondary)]">
                      <span className="w-2 h-2 rounded-xs bg-blue-500" />
                      Doanh thu
                    </span>
                    <span className="font-semibold text-[var(--admin-text-primary)] tabular-nums">
                      {(Number(hoveredItem.revenue) || 0).toLocaleString('vi-VN')} VNĐ
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-[var(--admin-text-secondary)]">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      Đăng ký
                    </span>
                    <span
                      style={{ color: 'var(--admin-accent-emerald)' }}
                      className="font-semibold tabular-nums"
                    >
                      {(Number(hoveredItem.enrollments) || 0).toLocaleString('vi-VN')} lượt
                    </span>
                  </div>
                </div>
              )}

              <svg
                viewBox="0 0 740 278"
                className="w-full h-auto"
                role="img"
                aria-label={`Biểu đồ doanh thu và lượt đăng ký năm ${revenueYear}`}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                <defs>
                  <linearGradient id="admin-revenue-bar-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#60A5FA" />
                    <stop offset="100%" stopColor="#2563EB" />
                  </linearGradient>
                </defs>

                {Array.from({ length: 5 }, (_, i) => {
                  const y = 24 + i * 52;
                  const revValue = Math.round((maxRevenue * (4 - i)) / 4);
                  const enrollValue = Math.round((maxEnrollments * (4 - i)) / 4);
                  return (
                    <g key={`grid-${i}`}>
                      <line
                        x1="84"
                        y1={y}
                        x2="656"
                        y2={y}
                        stroke="currentColor"
                        strokeDasharray="3 3"
                        opacity="0.16"
                      />
                      <text
                        x="76"
                        y={y + 4}
                        textAnchor="end"
                        fill="currentColor"
                        fontSize="11"
                        opacity="0.75"
                      >
                        {revValue.toLocaleString('vi-VN')}
                      </text>
                      <text
                        x="664"
                        y={y + 4}
                        textAnchor="start"
                        fill="var(--admin-accent-emerald)"
                        fontSize="11"
                        opacity="0.85"
                      >
                        {enrollValue}
                      </text>
                    </g>
                  );
                })}

                {chartData.map((item, idx) => {
                  const slot = 572 / chartData.length;
                  const slotLeft = 84 + slot * idx;
                  const x = slotLeft + slot / 2;
                  const revenue = Math.max(0, Number(item.revenue) || 0);
                  const barHeight =
                    revenue > 0 ? Math.max(6, (revenue / maxRevenue) * 208) : 0;
                  const barWidth = Math.min(38, slot * 0.54);
                  const isHovered = hoveredIdx === idx;

                  return (
                    <g
                      key={`bar-${idx}`}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={slotLeft}
                        y={20}
                        width={slot}
                        height={224}
                        rx="6"
                        fill="currentColor"
                        opacity={isHovered ? 0.06 : 0}
                      />
                      {barHeight > 0 && (
                        <path
                          d={roundedTopBarPath(
                            x - barWidth / 2,
                            232 - barHeight,
                            barWidth,
                            barHeight,
                            6
                          )}
                          fill="url(#admin-revenue-bar-grad)"
                          opacity={hoveredIdx === null || isHovered ? 1 : 0.65}
                        />
                      )}
                      <text
                        x={x}
                        y="256"
                        textAnchor="middle"
                        fill="currentColor"
                        fontSize="11"
                        fontWeight={isHovered ? 700 : 400}
                        opacity={isHovered ? 1 : 0.8}
                      >
                        {item.month}
                      </text>
                    </g>
                  );
                })}

                <polyline
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  pointerEvents="none"
                  points={chartData
                    .map((item, idx) => {
                      const x = 84 + (572 / chartData.length) * (idx + 0.5);
                      const y =
                        232 -
                        (Math.max(0, Number(item.enrollments) || 0) / maxEnrollments) * 208;
                      return `${x},${y}`;
                    })
                    .join(' ')}
                />

                {chartData.map((item, idx) => {
                  const x = 84 + (572 / chartData.length) * (idx + 0.5);
                  const y =
                    232 -
                    (Math.max(0, Number(item.enrollments) || 0) / maxEnrollments) * 208;
                  const isHovered = hoveredIdx === idx;
                  return (
                    <circle
                      key={`point-${idx}`}
                      cx={x}
                      cy={y}
                      r={isHovered ? 6 : 4.2}
                      fill="#10b981"
                      stroke="var(--admin-bg-surface)"
                      strokeWidth="2"
                      pointerEvents="none"
                    />
                  );
                })}
              </svg>
            </div>
          )
        ) : trafficLoading ? (
          <div className="h-[250px] rounded-xl bg-[var(--admin-bg-control)]/40 animate-pulse" />
        ) : dailyTraffic.length === 0 ? (
          <div className="h-[250px] flex flex-col items-center justify-center text-[var(--admin-text-muted)] text-xs border border-dashed border-[var(--admin-border)] rounded-xl">
            <Activity className="w-7 h-7 mb-2 opacity-60" />
            <span>Chưa có dữ liệu lượng truy cập</span>
          </div>
        ) : (
          <div className="min-w-[600px] text-[var(--admin-text-secondary)] relative">
            {/* Frosted-Glass Traffic Tooltip */}
            {hoveredTrafficItem && (
              <div
                className="pointer-events-none absolute z-20 -translate-x-1/2 rounded-xl border border-violet-500/30 bg-[var(--admin-bg-surface)]/90 backdrop-blur-md px-3.5 py-2 shadow-lg text-xs space-y-0.5 transition-all duration-150"
                style={{
                  left: `${Math.min(86, Math.max(14, (hoveredTrafficItem.x / 740) * 100))}%`,
                  top: `${Math.max(8, (hoveredTrafficItem.y / 278) * 100 - 16)}%`,
                }}
              >
                <div className="text-[11px] text-[var(--admin-text-secondary)]">
                  Ngày {hoveredTrafficItem.fullDate || hoveredTrafficItem.date}:
                </div>
                <div className="font-bold text-[var(--admin-text-primary)] tabular-nums">
                  {hoveredTrafficItem.visits.toLocaleString('vi-VN')} lượt truy cập
                </div>
              </div>
            )}

            <svg
              viewBox="0 0 740 278"
              className="w-full h-auto"
              role="img"
              aria-label="Biểu đồ lượng truy cập theo ngày"
              onMouseLeave={() => setHoveredTrafficIdx(null)}
            >
              <defs>
                <linearGradient id="admin-traffic-area-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {Array.from({ length: 6 }, (_, i) => {
                const y = trafficTop + (i * trafficHeight) / 5;
                const val = Math.round((trafficAxisMax * (5 - i)) / 5);
                return (
                  <g key={`t-grid-${i}`}>
                    <line
                      x1={trafficLeft}
                      y1={y}
                      x2={trafficRight}
                      y2={y}
                      stroke="currentColor"
                      strokeDasharray="3 3"
                      opacity="0.16"
                    />
                    <text
                      x={trafficLeft - 10}
                      y={y + 4}
                      textAnchor="end"
                      fill="currentColor"
                      fontSize="11"
                      opacity="0.75"
                    >
                      {val.toLocaleString('vi-VN')}
                    </text>
                  </g>
                );
              })}

              {/* Area + Curve */}
              <path d={trafficAreaPath} fill="url(#admin-traffic-area-grad)" />
              <path
                d={trafficLinePath}
                fill="none"
                stroke="#8B5CF6"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Hover guide line */}
              {hoveredTrafficItem && (
                <line
                  x1={hoveredTrafficItem.x}
                  y1={trafficTop}
                  x2={hoveredTrafficItem.x}
                  y2={trafficBottom}
                  stroke="#8B5CF6"
                  strokeDasharray="3 3"
                  opacity="0.6"
                />
              )}

              {/* Points + X labels + Invisible hover hit zones */}
              {trafficPoints.map((pt, idx) => {
                const isHovered = hoveredTrafficIdx === idx;
                const hitWidth =
                  trafficPoints.length > 1
                    ? (trafficRight - trafficLeft) / (trafficPoints.length - 1)
                    : 120;

                return (
                  <g
                    key={`t-pt-${idx}`}
                    onMouseEnter={() => setHoveredTrafficIdx(idx)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={pt.x - hitWidth / 2}
                      y={trafficTop}
                      width={hitWidth}
                      height={trafficHeight + 24}
                      fill="transparent"
                    />
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHovered ? 6 : 4.2}
                      fill={isHovered ? '#A78BFA' : '#8B5CF6'}
                      stroke="var(--admin-bg-surface)"
                      strokeWidth="2"
                    />
                    <text
                      x={pt.x}
                      y="256"
                      textAnchor="middle"
                      fill="currentColor"
                      fontSize="11"
                      fontWeight={isHovered ? 700 : 400}
                      opacity={isHovered ? 1 : 0.8}
                    >
                      {pt.date}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </div>
    </section>
  );
};
