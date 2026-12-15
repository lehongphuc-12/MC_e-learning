import React from 'react';
import { Award } from 'lucide-react';
import { TopCourseStat } from '../../types/adminTypes';

interface TopCoursesCardProps {
  courses: TopCourseStat[];
}

export const TopCoursesCard: React.FC<TopCoursesCardProps> = ({ courses }) => {
  const maxEnrollments = Math.max(
    1,
    ...courses.map((c) => Math.max(0, Number(c.enrollmentCount) || 0))
  );
  const allZeroEnrollments = courses.every((c) => (Number(c.enrollmentCount) || 0) === 0);
  const maxRevenue = Math.max(
    1,
    ...courses.map((c) => Math.max(0, Number(c.revenue) || 0))
  );

  return (
    <section className="lg:col-span-8 h-full rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-6 flex flex-col justify-between gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-[var(--admin-text-primary)] flex items-center gap-2">
          <Award className="w-4 h-4 text-blue-500" />
          <span>Top khóa học nổi bật</span>
        </h2>
        <span className="text-[11px] text-[var(--admin-text-muted)]">
          Xếp hạng theo lượt đăng ký & doanh thu
        </span>
      </div>

      {courses.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-10 text-[var(--admin-text-muted)] text-xs border border-dashed border-[var(--admin-border)] rounded-xl">
          <Award className="w-7 h-7 mb-2 opacity-50" />
          <span>Chưa có dữ liệu khóa học nổi bật</span>
        </div>
      ) : (
        <div className="space-y-4">
          {courses.slice(0, 5).map((course, idx) => {
            const enrollments = Math.max(0, Number(course.enrollmentCount) || 0);
            const revenue = Math.max(0, Number(course.revenue) || 0);
            const ratio = allZeroEnrollments
              ? revenue > 0
                ? (revenue / maxRevenue) * 100
                : 0
              : (enrollments / maxEnrollments) * 100;
            const percent = Math.round(ratio);
            const rank = String(idx + 1).padStart(2, '0');

            return (
              <div key={course.courseId || idx} className="space-y-1.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`text-xs font-bold tabular-nums px-2 py-0.5 rounded-md shrink-0 mt-0.5 ${
                        idx === 0
                          ? 'bg-blue-500/15 text-blue-400 border border-blue-500/25'
                          : 'bg-[var(--admin-bg-control)] text-[var(--admin-text-muted)]'
                      }`}
                    >
                      {rank}
                    </span>
                    <div className="min-w-0">
                      <p
                        title={course.title}
                        className="text-sm font-semibold text-[var(--admin-text-primary)] line-clamp-1"
                      >
                        {course.title}
                      </p>
                      <p className="text-xs text-[var(--admin-text-muted)] truncate">
                        {course.instructorName}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0 text-right tabular-nums">
                    <span className="text-xs text-[var(--admin-text-secondary)]">
                      <strong className="font-semibold text-[var(--admin-text-primary)]">
                        {enrollments.toLocaleString('vi-VN')}
                      </strong>{' '}
                      lượt đăng ký
                    </span>
                    <span className="text-xs font-bold text-[var(--admin-text-primary)] min-w-[92px]">
                      {revenue.toLocaleString('vi-VN')} VNĐ
                    </span>
                  </div>
                </div>

                {/* Progress bar + percentage */}
                <div className="flex items-center gap-2.5 pl-9">
                  <div className="flex-1 h-2 rounded-full bg-[var(--admin-bg-control)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-500"
                      style={{ width: `${Math.max(percent > 0 ? 4 : 0, Math.min(100, percent))}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-[var(--admin-text-muted)] tabular-nums w-9 text-right">
                    {percent}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
