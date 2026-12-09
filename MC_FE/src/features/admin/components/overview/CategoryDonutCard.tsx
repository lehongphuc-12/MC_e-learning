import React, { useMemo, useState } from 'react';
import { PieChart } from 'lucide-react';
import { CourseCategoryStat } from '../../types/adminTypes';

interface CategoryDonutCardProps {
  categories: CourseCategoryStat[];
  totalCourses: number;
}

const DONUT_PALETTE = [
  '#3B82F6', // blue-500
  '#10B981', // emerald-500
  '#F59E0B', // amber-500
  '#A855F7', // purple-500
  '#06B6D4', // cyan-500
  '#F43F5E', // rose-500
  '#6366F1', // indigo-500
];

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number) {
  const angleRad = ((angleDeg - 90) * Math.PI) / 180.0;
  return {
    x: cx + radius * Math.cos(angleRad),
    y: cy + radius * Math.sin(angleRad),
  };
}

function createRoundedDonutArcPath(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startAngle: number,
  endAngle: number,
  cornerRadius: number
): string {
  const sweep = endAngle - startAngle;
  if (sweep <= 0.5) return '';

  // For full circle (single category), render two 180-deg arcs
  if (sweep >= 359.5) {
    const mid = startAngle + 180;
    return [
      createRoundedDonutArcPath(cx, cy, innerR, outerR, startAngle, mid - 0.5, 0),
      createRoundedDonutArcPath(cx, cy, innerR, outerR, mid, endAngle - 0.5, 0),
    ].join(' ');
  }

  const maxCorner = Math.min(cornerRadius, (outerR - innerR) / 2.2, (sweep * Math.PI * innerR) / 360);
  const outerOffsetDeg = (maxCorner / outerR) * (180 / Math.PI);
  const innerOffsetDeg = (maxCorner / innerR) * (180 / Math.PI);

  const oStart = polarToCartesian(cx, cy, outerR, startAngle + outerOffsetDeg);
  const oEnd = polarToCartesian(cx, cy, outerR, endAngle - outerOffsetDeg);
  const iEnd = polarToCartesian(cx, cy, innerR, endAngle - innerOffsetDeg);
  const iStart = polarToCartesian(cx, cy, innerR, startAngle + innerOffsetDeg);

  const oCornerStart = polarToCartesian(cx, cy, outerR - maxCorner, startAngle);
  const oCornerEnd = polarToCartesian(cx, cy, outerR - maxCorner, endAngle);
  const iCornerEnd = polarToCartesian(cx, cy, innerR + maxCorner, endAngle);
  const iCornerStart = polarToCartesian(cx, cy, innerR + maxCorner, startAngle);

  const largeArc = sweep - outerOffsetDeg * 2 > 180 ? 1 : 0;
  const innerLargeArc = sweep - innerOffsetDeg * 2 > 180 ? 1 : 0;

  if (maxCorner < 0.8) {
    const p1 = polarToCartesian(cx, cy, outerR, startAngle);
    const p2 = polarToCartesian(cx, cy, outerR, endAngle);
    const p3 = polarToCartesian(cx, cy, innerR, endAngle);
    const p4 = polarToCartesian(cx, cy, innerR, startAngle);
    const l = sweep > 180 ? 1 : 0;
    return `M ${p1.x} ${p1.y} A ${outerR} ${outerR} 0 ${l} 1 ${p2.x} ${p2.y} L ${p3.x} ${p3.y} A ${innerR} ${innerR} 0 ${l} 0 ${p4.x} ${p4.y} Z`;
  }

  return [
    `M ${oStart.x.toFixed(2)} ${oStart.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${oEnd.x.toFixed(2)} ${oEnd.y.toFixed(2)}`,
    `Q ${polarToCartesian(cx, cy, outerR, endAngle).x.toFixed(2)} ${polarToCartesian(cx, cy, outerR, endAngle).y.toFixed(2)} ${oCornerEnd.x.toFixed(2)} ${oCornerEnd.y.toFixed(2)}`,
    `L ${iCornerEnd.x.toFixed(2)} ${iCornerEnd.y.toFixed(2)}`,
    `Q ${polarToCartesian(cx, cy, innerR, endAngle).x.toFixed(2)} ${polarToCartesian(cx, cy, innerR, endAngle).y.toFixed(2)} ${iEnd.x.toFixed(2)} ${iEnd.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${innerLargeArc} 0 ${iStart.x.toFixed(2)} ${iStart.y.toFixed(2)}`,
    `Q ${polarToCartesian(cx, cy, innerR, startAngle).x.toFixed(2)} ${polarToCartesian(cx, cy, innerR, startAngle).y.toFixed(2)} ${iCornerStart.x.toFixed(2)} ${iCornerStart.y.toFixed(2)}`,
    `L ${oCornerStart.x.toFixed(2)} ${oCornerStart.y.toFixed(2)}`,
    `Q ${polarToCartesian(cx, cy, outerR, startAngle).x.toFixed(2)} ${polarToCartesian(cx, cy, outerR, startAngle).y.toFixed(2)} ${oStart.x.toFixed(2)} ${oStart.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

export const CategoryDonutCard: React.FC<CategoryDonutCardProps> = ({
  categories,
  totalCourses,
}) => {
  const [hoveredId, setHoveredId] = useState<number | null>(null);

  const items = useMemo(() => {
    const valid = categories.filter((c) => c.courseCount > 0);
    const total = valid.reduce((sum, c) => sum + c.courseCount, 0) || totalCourses || 0;
    const paddingAngle = valid.length > 1 ? 4 : 0;
    const availableAngle = 360 - paddingAngle * valid.length;

    let currentAngle = 0;
    return valid.map((cat, idx) => {
      const ratio = total > 0 ? cat.courseCount / total : 0;
      const sweep = ratio * availableAngle;
      const startAngle = currentAngle;
      const endAngle = currentAngle + sweep;
      currentAngle = endAngle + paddingAngle;

      return {
        ...cat,
        color: DONUT_PALETTE[idx % DONUT_PALETTE.length],
        percent: total > 0 ? (cat.courseCount / total) * 100 : 0,
        startAngle,
        endAngle,
      };
    });
  }, [categories, totalCourses]);

  const displayTotal =
    items.reduce((sum, item) => sum + item.courseCount, 0) || totalCourses || 0;

  // Kiểm tra độ dài tên danh mục: nếu <= 4 danh mục và tên ngắn thì chia 2 cột; ngược lại 1 cột dọc để không lệch hàng
  const useTwoColumns =
    items.length > 0 &&
    items.length <= 4 &&
    items.every((item) => item.categoryName.trim().length <= 18);

  const hoveredItem = items.find((i) => i.categoryId === hoveredId) ?? null;

  return (
    <section className="lg:col-span-4 h-full rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-6 flex flex-col justify-between gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-[var(--admin-text-primary)] flex items-center gap-2">
          <PieChart className="w-4 h-4 text-purple-500" />
          <span>Phân bổ khóa học theo danh mục</span>
        </h2>
      </div>

      {items.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-10 text-[var(--admin-text-muted)] text-xs border border-dashed border-[var(--admin-border)] rounded-xl">
          <PieChart className="w-7 h-7 mb-2 opacity-50" />
          <span>Chưa có dữ liệu phân bổ danh mục</span>
        </div>
      ) : (
        <>
          {/* Donut Chart */}
          <div className="relative mx-auto w-[196px] h-[196px] flex items-center justify-center my-1">
            <svg viewBox="0 0 200 200" className="w-full h-full overflow-visible" role="img" aria-label="Biểu đồ phân bổ khóa học theo danh mục">
              {items.map((item) => {
                const isHovered = hoveredId === item.categoryId;
                const path = createRoundedDonutArcPath(
                  100,
                  100,
                  68, // innerRadius ~68%
                  isHovered ? 92 : 88, // outerRadius ~88%
                  item.startAngle,
                  item.endAngle,
                  6 // cornerRadius=6
                );
                return (
                  <path
                    key={item.categoryId}
                    d={path}
                    fill={item.color}
                    opacity={hoveredId === null || isHovered ? 1 : 0.45}
                    className="transition-all duration-200 cursor-pointer"
                    onMouseEnter={() => setHoveredId(item.categoryId)}
                    onMouseLeave={() => setHoveredId(null)}
                  >
                    <title>{`${item.categoryName}: ${item.courseCount} khóa (${item.percent.toFixed(1)}%)`}</title>
                  </path>
                );
              })}
            </svg>

            {/* Centered Text Inside Donut */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-6 text-center">
              <span className="text-2xl font-bold text-[var(--admin-text-primary)] tabular-nums leading-none">
                {hoveredItem ? hoveredItem.courseCount : displayTotal}
              </span>
              <span className="text-[11px] font-medium text-[var(--admin-text-secondary)] mt-1 line-clamp-1">
                {hoveredItem ? hoveredItem.categoryName : 'Khóa học'}
              </span>
            </div>
          </div>

          {/* Adaptive Legend (2 cols if short names <= 4 items, else 1 col) */}
          <div
            className={`grid gap-x-4 gap-y-2 pt-3 border-t border-[var(--admin-border)] ${
              useTwoColumns ? 'grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {items.map((item) => {
              const isHovered = hoveredId === item.categoryId;
              return (
                <div
                  key={item.categoryId}
                  onMouseEnter={() => setHoveredId(item.categoryId)}
                  onMouseLeave={() => setHoveredId(null)}
                  className={`flex items-center justify-between gap-2 text-xs rounded-lg px-1.5 py-1 transition-colors cursor-default ${
                    isHovered ? 'bg-[var(--admin-bg-hover)]' : ''
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span
                      title={item.categoryName}
                      className="text-[var(--admin-text-secondary)] truncate font-medium"
                    >
                      {item.categoryName}
                    </span>
                  </div>
                  <span className="text-[var(--admin-text-primary)] font-semibold tabular-nums shrink-0">
                    {item.courseCount}{' '}
                    <span className="text-[11px] font-normal text-[var(--admin-text-muted)]">
                      ({item.percent.toFixed(1)}%)
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
};
