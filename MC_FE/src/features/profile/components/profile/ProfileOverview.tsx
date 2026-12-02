import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart2,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  PlayCircle,
  Trophy,
  Zap,
} from 'lucide-react';
import { useLearnedCoursesQuery } from '../../../courses/hooks/useCoursesQuery';
import { useActivityLogsQuery, useLearningStreakQuery } from '../../../courses/hooks/useLearningQueries';

interface ProfileOverviewProps {
  onNavigate: (screen: any) => void;
}

const progressBarColor = (p: number) => {
  if (p >= 80) return 'bg-emerald-500';
  if (p >= 50) return 'bg-blue-600';
  return 'bg-amber-500';
};

const progressTextColor = (p: number) => {
  if (p >= 80) return 'text-emerald-700';
  if (p >= 50) return 'text-blue-700';
  return 'text-amber-700';
};

export const ProfileOverview: React.FC<ProfileOverviewProps> = ({ onNavigate }) => {
  const navigate = useNavigate();
  const [activityTab, setActivityTab] = useState<'courses' | 'activity'>('courses');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const { data: apiEnrolledCourses, isLoading } = useLearnedCoursesQuery();
  const { data: activityLogs = [], isLoading: isLogsLoading } = useActivityLogsQuery();
  const { data: streakData } = useLearningStreakQuery();

  const enrolledCourses = apiEnrolledCourses || [];
  const totalEnrolled = enrolledCourses.length;
  const completedLectures = enrolledCourses.reduce(
    (sum, c) => sum + (c.completedLecturesCount || 0),
    0
  );
  const totalCertificates = enrolledCourses.filter((c) => !!c.certificateId).length;
  const avgProgress =
    enrolledCourses.length > 0
      ? Math.round(
          enrolledCourses.reduce((sum, c) => sum + c.progressPercent, 0) /
            enrolledCourses.length
        )
      : 0;

  const currentLogs = activityLogs.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );
  const totalPages = Math.ceil(activityLogs.length / itemsPerPage);

  const stats = [
    { label: 'Khóa học đã đăng ký', value: totalEnrolled },
    { label: 'Bài giảng hoàn thành', value: completedLectures },
    { label: 'Chứng chỉ đạt được', value: totalCertificates },
    { label: 'Tiến độ trung bình', value: `${avgProgress}%` },
  ];

  const recentCourses = enrolledCourses.slice(0, 4).map((c) => ({
    id: c.course.id,
    title: c.course.title,
    category: c.course.category,
    progress: c.progressPercent,
    thumb: c.course.thumbnail,
    instructor: c.course.instructor.name,
    nextLesson: c.lastLectureTitle || 'Tiếp tục bài học',
  }));

  const currentStreak = streakData?.currentStreak || 0;
  const longestStreak = streakData?.longestStreak || 0;

  return (
    <div className="space-y-6">
      {/* Summary Metrics (Typographic, crisp 1px grid dividers) */}
      <section
        aria-label="Thống kê học tập"
        className="rounded-2xl border border-slate-200 bg-slate-200 overflow-hidden grid grid-cols-2 lg:grid-cols-4 gap-px"
      >
        {stats.map((s) => (
          <div key={s.label} className="bg-white px-5 py-4">
            <div className="text-xs font-medium text-slate-500">{s.label}</div>
            {isLoading ? (
              <div className="h-7 w-12 bg-slate-100 rounded animate-pulse mt-2" />
            ) : (
              <div className="text-2xl font-bold text-slate-900 tracking-tight tabular-nums mt-1.5">
                {s.value}
              </div>
            )}
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Main Column: Courses & Recent Activity */}
        <section className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div role="tablist" aria-label="Tiến độ và hoạt động" className="flex border-b border-slate-100">
            <button
              type="button"
              role="tab"
              aria-selected={activityTab === 'courses'}
              onClick={() => setActivityTab('courses')}
              className={`flex-1 py-3.5 px-4 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer border-b-2 ${
                activityTab === 'courses'
                  ? 'text-blue-600 border-blue-600 bg-blue-50/30'
                  : 'text-slate-500 border-transparent hover:text-slate-800 hover:bg-slate-50/50'
              }`}
            >
              <BarChart2 className="w-4 h-4" />
              <span>Khóa học của tôi</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activityTab === 'activity'}
              onClick={() => setActivityTab('activity')}
              className={`flex-1 py-3.5 px-4 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer border-b-2 ${
                activityTab === 'activity'
                  ? 'text-blue-600 border-blue-600 bg-blue-50/30'
                  : 'text-slate-500 border-transparent hover:text-slate-800 hover:bg-slate-50/50'
              }`}
            >
              <Zap className="w-4 h-4" />
              <span>Hoạt động gần đây</span>
            </button>
          </div>

          {activityTab === 'courses' && (
            <div className="divide-y divide-slate-100">
              {isLoading ? (
                <div className="p-5 space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex gap-4 animate-pulse">
                      <div className="w-20 h-14 rounded-xl bg-slate-100 shrink-0" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-slate-100 rounded w-2/3" />
                        <div className="h-3 bg-slate-100 rounded w-1/3" />
                        <div className="h-2 bg-slate-100 rounded w-full" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : recentCourses.length > 0 ? (
                recentCourses.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-col sm:flex-row sm:items-center gap-4 px-5 py-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <Link
                      to={`/courses/${c.id}`}
                      className="flex items-start gap-3.5 flex-1 min-w-0 group"
                    >
                      <img
                        src={c.thumb}
                        alt={c.title}
                        className="w-20 h-14 rounded-xl object-cover shrink-0 border border-slate-200/80 bg-slate-100"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1">
                          {c.title}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">
                          Giảng viên: <span className="font-medium text-slate-700">{c.instructor}</span>
                        </p>
                        <div className="mt-2.5 space-y-1.5">
                          <div className="flex justify-between items-center text-xs gap-2">
                            <span className="text-slate-500 truncate">
                              Tiếp theo: <span className="text-slate-700 font-medium">{c.nextLesson}</span>
                            </span>
                            <span className={`font-bold tabular-nums shrink-0 ${progressTextColor(c.progress)}`}>
                              {c.progress}%
                            </span>
                          </div>
                          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${progressBarColor(c.progress)} transition-all duration-500`}
                              style={{ width: `${c.progress}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </Link>

                    <Link
                      to={`/courses/${c.id}`}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-blue-600 text-slate-700 hover:text-white text-xs font-semibold transition-colors shrink-0"
                    >
                      <PlayCircle className="w-3.5 h-3.5" />
                      <span>{c.progress >= 100 ? 'Xem lại' : 'Học tiếp'}</span>
                    </Link>
                  </div>
                ))
              ) : (
                <div className="px-6 py-12 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-medium text-slate-700">Bạn chưa đăng ký khóa học nào.</p>
                  <p className="text-xs text-slate-500">
                    Bắt đầu lộ trình MC chuyên nghiệp với các khóa học thực chiến tại MSEEK.
                  </p>
                </div>
              )}

              <div className="px-5 py-3.5 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => onNavigate('my-courses')}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                >
                  Xem tất cả khóa học đã đăng ký
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('courses')}
                  className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-semibold transition-colors cursor-pointer"
                >
                  <span>Khám phá thêm</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {activityTab === 'activity' && (
            <div className="divide-y divide-slate-100">
              {isLogsLoading ? (
                <div className="p-5 space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-12 bg-slate-100 rounded-xl animate-pulse" />
                  ))}
                </div>
              ) : currentLogs.length > 0 ? (
                currentLogs.map((a, i) => {
                  const content = (
                    <>
                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm shrink-0 mt-0.5 ${a.accent}`}
                        aria-hidden="true"
                      >
                        {a.emoji}
                      </span>
                      <div className="flex-1 min-w-0 text-left">
                        <p className="text-sm text-slate-800 font-medium leading-snug group-hover:text-blue-600 transition-colors">
                          {a.text}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">{a.time}</p>
                      </div>
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-1" />
                    </>
                  );

                  return a.link ? (
                    <button
                      key={i}
                      type="button"
                      onClick={() => navigate(a.link)}
                      className="w-full flex items-start gap-3 px-5 py-4 hover:bg-slate-50/70 transition-colors cursor-pointer group"
                    >
                      {content}
                    </button>
                  ) : (
                    <div key={i} className="flex items-start gap-3 px-5 py-4">
                      {content}
                    </div>
                  );
                })
              ) : (
                <div className="px-6 py-12 text-center text-slate-500 text-sm">
                  Chưa có hoạt động học tập nào gần đây.
                </div>
              )}

              {totalPages > 1 && (
                <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between bg-slate-50/40">
                  <span className="text-xs text-slate-500 font-medium tabular-nums">
                    Trang {currentPage} / {totalPages}
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      aria-label="Trang trước"
                      className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      aria-label="Trang sau"
                      className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Right Column: Learning Streak */}
        <aside>
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Chuỗi ngày học</h3>
              <Flame className={`w-4 h-4 ${currentStreak > 0 ? 'text-amber-500' : 'text-slate-400'}`} />
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-slate-900 tracking-tight tabular-nums">
                {currentStreak}
              </span>
              <span className="text-sm font-medium text-slate-500">ngày liên tiếp</span>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="flex items-center gap-2 text-slate-600">
                  <Trophy className="w-4 h-4 text-slate-400" />
                  <span>Kỷ lục dài nhất</span>
                </span>
                <strong className="font-semibold text-slate-900 tabular-nums">
                  {longestStreak} ngày
                </strong>
              </div>

              <p className="text-xs text-slate-500 leading-relaxed">
                {currentStreak === 0
                  ? 'Hoàn thành ít nhất một bài giảng hôm nay để bắt đầu chuỗi ngày học mới.'
                  : 'Duy trì học mỗi ngày để giữ vững chuỗi hiện tại.'}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
