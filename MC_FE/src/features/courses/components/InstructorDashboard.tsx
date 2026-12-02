// =============================================================================
// InstructorDashboard.tsx  —  Main Overview Dashboard for Instructors
// =============================================================================

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { request } from '../../../services/api';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Users,
  PlusCircle,
  Mic,
  CheckCircle2,
  FileEdit,
  Sparkles,
  TrendingUp,
  DollarSign,
  ArrowRight,
  Layers,
  Eye,
} from 'lucide-react';
import { useInstructorCourses } from '../hooks/useInstructorCourses';
import { useAuthStore } from '../../../store/useAuthStore';

export const InstructorDashboard: React.FC = () => {
  const navigate = useNavigate();

  // Logged in user info
  const user = useAuthStore((state) => state.user);

  // Fetch real instructor courses
  const { data: pageData, isLoading } = useInstructorCourses({
    page: 1,
    limit: 100,
  });

  // Enrollment statistics are fetched from the instructor-authorized backend endpoint.
  // Never treat missing enrollment data as zero: show a loading/error state instead.
  const { data: enrollmentCounts, isLoading: enrollmentsLoading, isError: enrollmentsError, error: enrollmentError, refetch: refetchEnrollments } = useQuery({
    queryKey: ['enrollments', 'instructor', 'course-stats'],
    queryFn: async () => {
      const response = await request<{ success: boolean; data: Array<{ courseId: number; studentCount: number }> }>(
        '/v1/enrollments/instructor/course-stats',
      );
      if (!response.success || !Array.isArray(response.data)) {
        throw new Error('Không thể tải thống kê học viên');
      }
      return new Map(response.data.map((item) => [Number(item.courseId), Number(item.studentCount)]));
    },
    staleTime: 60_000,
    refetchInterval: 60_000,
    retry: 1,
  });
  const enrollmentErrorMessage = enrollmentError instanceof Error ? enrollmentError.message : "Không thể tải thống kê học viên";
  const enrollmentDisplay = (value: number) => enrollmentsError
    ? 'Lỗi tải dữ liệu'
    : enrollmentsLoading || !enrollmentCounts ? '...' : value.toLocaleString('vi-VN');
  const studentCountFor = (courseId: number) => enrollmentCounts?.get(Number(courseId)) ?? 0;
  const courses = pageData?.data ?? [];
  const totalCount = pageData?.pagination?.total ?? courses.length;

  const publishedCount = courses.filter((c) => c.status === 'PUBLISHED').length;
  const draftCount = courses.filter((c) => c.status === 'DRAFT').length;

  // Calculate total course value / tuition sum
  const totalRevenueVnd = courses.reduce((sum, c) => sum + (c.price || 0), 0);

  // Format currency helper (VNĐ)
  const formatVND = (price?: number) => {
    if (!price || price === 0) return 'Miễn phí';
    return `${price.toLocaleString('vi-VN')} ₫`;
  };

  return (
    <div className="min-h-screen bg-slate-50/70 pb-16 font-sans">
      {/* ── Top Hero Banner ── */}
      <div className="relative isolate overflow-hidden bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 text-white shadow-xl">
        {/* Background decorative elements */}
        <div aria-hidden="true" className="instructor-hero-orb pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-blue-400/15 blur-3xl" />
        <div aria-hidden="true" className="instructor-hero-orb instructor-hero-orb-delay pointer-events-none absolute -bottom-16 left-1/3 h-56 w-56 rounded-full bg-indigo-400/15 blur-2xl" />
        <div aria-hidden="true" className="instructor-hero-sheen pointer-events-none absolute inset-0 opacity-30" />

        <div className="mx-auto max-w-7xl px-6 py-8 relative z-10">
          <div className="flex items-center gap-4">
            <img
              src={user?.avatar || 'https://ui-avatars.com/api/?name=Instructor&background=2563eb&color=fff'}
              alt={user?.name || 'Giảng viên'}
              className="h-16 w-16 rounded-2xl object-cover ring-2 ring-blue-400/40 shadow-lg"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
                  Xin chào, {user?.name || 'Giảng viên'}!
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/20 px-3 py-1 text-xs font-bold text-blue-300 border border-blue-400/30">
                  <Sparkles className="instructor-hero-sparkle h-3.5 w-3.5" />
                  Giảng viên Chuyên nghiệp
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-300">
                Chào mừng bạn quay trở lại. Tổng quan hoạt động đào tạo và các khóa học của bạn hôm nay.
              </p>
            </div>
          </div>

          {/* ── Metric Cards Row (6 Cards) ── */}
          <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
            <div className="instructor-metric-card rounded-2xl bg-white/10 backdrop-blur-md p-4 border border-white/10 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-300 font-semibold uppercase tracking-wider">Tổng khóa học</span>
                <div className="h-7 w-7 rounded-lg bg-blue-500/20 text-blue-300 flex items-center justify-center">
                  <BookOpen className="h-3.5 w-3.5" />
                </div>
              </div>
              <p className="mt-2 text-2xl font-black text-white">{isLoading ? '...' : totalCount}</p>
              <p className="text-[10px] text-blue-200/80 mt-1">Đang quản lý</p>
            </div>

            <div className="instructor-metric-card rounded-2xl bg-white/10 backdrop-blur-md p-4 border border-white/10 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-300 font-semibold uppercase tracking-wider">Đã xuất bản</span>
                <div className="h-7 w-7 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                </div>
              </div>
              <p className="mt-2 text-2xl font-black text-emerald-300">{isLoading ? '...' : publishedCount}</p>
              <p className="text-[10px] text-emerald-200/80 mt-1">Công khai học viên</p>
            </div>

            <div className="instructor-metric-card rounded-2xl bg-white/10 backdrop-blur-md p-4 border border-white/10 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-300 font-semibold uppercase tracking-wider">Chưa xuất bản</span>
                <div className="h-7 w-7 rounded-lg bg-amber-500/20 text-amber-300 flex items-center justify-center">
                  <FileEdit className="h-3.5 w-3.5" />
                </div>
              </div>
              <p className="mt-2 text-2xl font-black text-amber-300">{isLoading ? '...' : draftCount}</p>
              <p className="text-[10px] text-amber-200/80 mt-1">Bản nháp đang lưu</p>
            </div>

            <div className="instructor-metric-card rounded-2xl bg-white/10 backdrop-blur-md p-4 border border-white/10 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-300 font-semibold uppercase tracking-wider">Giá trị các khóa</span>
                <div className="h-7 w-7 rounded-lg bg-purple-500/20 text-purple-300 flex items-center justify-center">
                  <DollarSign className="h-3.5 w-3.5" />
                </div>
              </div>
              <p className="mt-2 text-lg font-black text-purple-200 truncate">{isLoading ? '...' : formatVND(totalRevenueVnd)}</p>
              <p className="text-[10px] text-purple-200/80 mt-1">Tổng học phí gốc</p>
            </div>

            <div className="instructor-metric-card rounded-2xl bg-white/10 backdrop-blur-md p-4 border border-white/10 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-300 font-semibold uppercase tracking-wider">Người tham gia</span>
                <div className="h-7 w-7 rounded-lg bg-cyan-500/20 text-cyan-300 flex items-center justify-center">
                  <Users className="h-3.5 w-3.5" />
                </div>
              </div>
              <p className="mt-2 text-2xl font-black text-cyan-200">
                {enrollmentDisplay(Array.from(enrollmentCounts?.values() ?? []).reduce((sum, count) => sum + count, 0))}
              </p>
              <p className="text-[10px] text-cyan-200/80 mt-1">Tổng lượt đăng ký</p>
            </div>

            <div className="instructor-metric-card rounded-2xl bg-white/10 backdrop-blur-md p-4 border border-white/10 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-300 font-semibold uppercase tracking-wider">Doanh thu tạm tính</span>
                <div className="h-7 w-7 rounded-lg bg-pink-500/20 text-pink-300 flex items-center justify-center">
                  <TrendingUp className="h-3.5 w-3.5" />
                </div>
              </div>
              <p className="mt-2 text-lg font-black text-pink-200 truncate">
                {enrollmentsError ? 'Lỗi tải dữ liệu' : enrollmentsLoading || !enrollmentCounts || isLoading ? '...' : formatVND(courses.reduce((sum, c) => sum + studentCountFor(c.courseId) * (c.price || 0), 0))}
              </p>
              <p className="text-[10px] text-pink-200/80 mt-1">Ước tính theo học phí gốc × học viên đang học; không phải doanh thu thanh toán</p>
            </div>
          </div>
        </div>
      </div>
      <style>{`
        @keyframes instructorHeroDrift {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); opacity: .55; }
          50% { transform: translate3d(-18px, 12px, 0) scale(1.08); opacity: .9; }
        }
        @keyframes instructorHeroSheen {
          0%, 12% { background-position: 140% 0; }
          54%, 100% { background-position: -40% 0; }
        }
        @keyframes instructorHeroSparkle {
          0%, 84%, 100% { transform: scale(1) rotate(0); filter: brightness(1); }
          90% { transform: scale(1.18) rotate(12deg); filter: brightness(1.3); }
        }
        @keyframes instructorMetricRise {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .instructor-hero-orb { animation: instructorHeroDrift 11s ease-in-out infinite; }
        .instructor-hero-orb-delay { animation-delay: -5.5s; }
        .instructor-hero-sheen {
          background: linear-gradient(110deg, transparent 35%, rgba(147, 197, 253, .16) 48%, rgba(255, 255, 255, .07) 52%, transparent 65%);
          background-size: 220% 100%;
          animation: instructorHeroSheen 18s ease-in-out infinite;
        }
        .instructor-hero-sparkle { animation: instructorHeroSparkle 5s ease-in-out infinite; }
        .instructor-metric-card { animation: instructorMetricRise .55s cubic-bezier(.16, 1, .3, 1) both; }
        .instructor-metric-card:nth-child(2) { animation-delay: 70ms; }
        .instructor-metric-card:nth-child(3) { animation-delay: 140ms; }
        .instructor-metric-card:nth-child(4) { animation-delay: 210ms; }
        .instructor-metric-card:nth-child(5) { animation-delay: 280ms; }
        .instructor-metric-card:nth-child(6) { animation-delay: 350ms; }
        @media (prefers-reduced-motion: reduce) {
          .instructor-hero-orb, .instructor-hero-sheen, .instructor-hero-sparkle, .instructor-metric-card {
            animation: none !important;
          }
        }
      `}</style>

      {enrollmentsError && (
        <div role="alert" className="mx-auto max-w-7xl px-6 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <span>Không tải được thống kê Enrollment: {enrollmentErrorMessage}. Kiểm tra API /api/v1/enrollments/instructor/course-stats và quyền Instructor.</span>
            <button type="button" onClick={() => void refetchEnrollments()} className="rounded-lg bg-red-100 px-3 py-2 font-semibold hover:bg-red-200">Thử lại</button>
          </div>
        </div>
      )}
      {/* ── Main Content Body ── */}
      <div className="mx-auto max-w-7xl px-6 pt-8 space-y-8">
        {/* Quick Navigation Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 xl:gap-5">
          <button
            type="button"
            onClick={() => navigate('/instructor/courses')}
            className="group flex min-h-28 min-w-0 items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 text-left shadow-sm transition-all hover:border-blue-500/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 sm:p-6"
          >
            <div className="flex min-w-0 items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 font-bold text-blue-600 transition-transform group-hover:scale-105">
                <BookOpen className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-slate-900 transition-colors group-hover:text-blue-600">
                  Quản lý danh sách khóa học
                </h3>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Xem chi tiết, chỉnh sửa học phí, trạng thái xuất bản
                </p>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-slate-400 transition-all group-hover:translate-x-1 group-hover:text-blue-600" />
          </button>

          <button
            type="button"
            onClick={() => navigate('/instructor/quizzes')}
            className="group flex min-h-28 min-w-0 items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 text-left shadow-sm transition-all hover:border-indigo-500/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 sm:p-6"
          >
            <div className="flex min-w-0 items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 font-bold text-indigo-600 transition-transform group-hover:scale-105">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-slate-900 transition-colors group-hover:text-indigo-600">
                  Quản lý Quiz
                </h3>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Tạo, chỉnh sửa và theo dõi bài kiểm tra
                </p>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-slate-400 transition-all group-hover:translate-x-1 group-hover:text-indigo-600" />
          </button>

          <button
            type="button"
            onClick={() => navigate('/instructor/speaking-assignments')}
            className="group flex min-h-28 min-w-0 items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 text-left shadow-sm transition-all hover:border-emerald-500/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 sm:p-6"
          >
            <div className="flex min-w-0 items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 font-bold text-emerald-600 transition-transform group-hover:scale-105">
                <Mic className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-slate-900 transition-colors group-hover:text-emerald-600">
                  Quản lý Speaking Assignment
                </h3>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Quản lý bài nói và theo dõi bài nộp
                </p>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-slate-400 transition-all group-hover:translate-x-1 group-hover:text-emerald-600" />
          </button>
        </div>

        {/* ── Recent Courses Table Section ── */}
        <div className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Layers className="h-5 w-5 text-blue-600" />
                <span>Danh sách khóa học gần đây</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Hiển thị các khóa học mới cập nhật trong hệ thống của bạn
              </p>
            </div>

            <button
              onClick={() => navigate('/instructor/courses')}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700 transition-colors cursor-pointer"
            >
              <span>Xem tất cả ({totalCount})</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center text-slate-400 space-y-2">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
              <p className="text-xs font-medium">Đang tải dữ liệu khóa học...</p>
            </div>
          ) : courses.length === 0 ? (
            <div className="py-12 text-center text-slate-500 space-y-3">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <BookOpen className="h-7 w-7" />
              </div>
              <p className="text-sm font-semibold text-slate-700">Chưa có khóa học nào</p>
              <p className="mx-auto max-w-sm text-xs text-slate-400">
                Bắt đầu bằng cách tạo khóa học đầu tiên để xây dựng lộ trình học cho học viên.
              </p>
              <button
                onClick={() => navigate('/instructor/courses/new')}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-500 cursor-pointer shadow-md shadow-blue-600/20"
              >
                <PlusCircle className="h-4 w-4" />
                Tạo khóa học ngay
              </button>
            </div>
          ) : (
            <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full table-fixed border-collapse text-left">
                <colgroup>
                  <col className="w-[29%]" />
                  <col className="w-[16%]" />
                  <col className="w-[12%]" />
                  <col className="w-[13%]" />
                  <col className="w-[16%]" />
                  <col className="w-[14%]" />
                </colgroup>
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="pb-3 px-4">Khóa học</th>
                    <th className="pb-3 px-4">Danh mục</th>
                    <th className="pb-3 px-4">Học phí (VNĐ)</th>
                    <th className="pb-3 px-4">Học viên</th>
                    <th className="pb-3 px-4">Trạng thái</th>
                    <th className="pb-3 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {courses.slice(0, 6).map((c) => (
                    <tr key={c.courseId} className="align-middle transition-colors hover:bg-slate-50/60 group">
                      <td className="min-w-0 px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => navigate(`/instructor/courses/${c.courseId}/lessons`)}
                          title={c.title}
                          aria-label={`Xem chi tiết và bài học: ${c.title}`}
                          className="group/item flex w-full min-w-0 cursor-pointer items-center gap-3 overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                          <img
                            src={c.thumbnailUrl || 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=120&h=80&fit=crop'}
                            alt={c.title}
                            className="h-10 w-14 rounded-lg object-cover border border-slate-200 shrink-0 group-hover/item:scale-105 transition-transform duration-300"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-slate-900 transition-colors group-hover/item:text-blue-600 sm:text-sm">
                              {c.title}
                            </p>
                            <p className="text-[11px] text-slate-400 line-clamp-1">
                              Trình độ: {c.level || 'Tất cả trình độ'}
                            </p>
                          </div>
                        </button>
                      </td>

                      <td className="min-w-0 px-4 py-3.5">
                        <span title={c.categoryName || 'Chưa phân loại'} className="block truncate rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                          {c.categoryName || 'Chưa phân loại'}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 font-bold text-slate-800">
                        {formatVND(c.price)}
                      </td>

                      <td className="px-4 py-3.5">
                        <span className="inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-md border border-cyan-200/80 bg-cyan-50 px-2 py-1 text-xs font-semibold text-cyan-700">
                          <Users className="h-3.5 w-3.5 text-cyan-600" />
                          <span>{enrollmentDisplay(studentCountFor(c.courseId))} học viên</span>
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        {c.status === 'PUBLISHED' ? (
                            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" /> Đã xuất bản
                          </span>
                        ) : (
                            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">
                            <FileEdit className="h-3 w-3" /> Bản nháp
                          </span>
                        )}
                      </td>

                      <td className="px-3 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => navigate(`/instructor/courses/${c.courseId}/edit`)}
                          title="Chỉnh sửa khóa học"
                          className="min-h-10 rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 transition-all hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/instructor/courses/${c.courseId}/learn`)}
                          title="Xem giao diện học"
                          aria-label={`Xem giao diện học: ${c.title}`}
                          className="flex min-h-10 min-w-10 items-center justify-center rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-white transition-all hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                          <Eye className="h-3.5 w-3.5 inline" />
                        </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="space-y-3 lg:hidden">
              {courses.slice(0, 6).map((c) => (
                <article key={c.courseId} className="min-w-0 rounded-xl border border-slate-200 p-4 transition-colors hover:border-blue-200 hover:bg-slate-50/50">
                  <button
                    type="button"
                    onClick={() => navigate(`/instructor/courses/${c.courseId}/lessons`)}
                    className="flex min-w-0 w-full items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <img
                      src={c.thumbnailUrl || 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=120&h=80&fit=crop'}
                      alt=""
                      className="h-12 w-16 shrink-0 rounded-lg border border-slate-200 object-cover"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 break-words text-sm font-bold leading-5 text-slate-900">{c.title}</span>
                      <span className="mt-1 block truncate text-xs text-slate-500">{c.categoryName || 'Chưa phân loại'}</span>
                    </span>
                  </button>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <span className="whitespace-nowrap text-sm font-bold text-slate-800">{formatVND(c.price)}</span>
                    {c.status === 'PUBLISHED' ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700"><CheckCircle2 className="h-3 w-3" /> Đã xuất bản</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700"><FileEdit className="h-3 w-3" /> Bản nháp</span>
                    )}
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-cyan-200/80 bg-cyan-50 px-2.5 py-1 text-xs font-semibold text-cyan-700">
                      <Users className="h-3.5 w-3.5 text-cyan-600" />
                      {enrollmentDisplay(studentCountFor(c.courseId))} học viên
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/instructor/courses/${c.courseId}/edit`)}
                      className="min-h-11 rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    >Sửa khóa học</button>
                    <button
                      type="button"
                      onClick={() => navigate(`/instructor/courses/${c.courseId}/learn`)}
                      className="min-h-11 rounded-lg bg-slate-800 px-3 text-sm font-bold text-white transition-colors hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    >Xem giao diện học</button>
                  </div>
                </article>
              ))}
            </div>
            </>
          )}
        </div>
      </div>

    </div>
  );
};

export default InstructorDashboard;
