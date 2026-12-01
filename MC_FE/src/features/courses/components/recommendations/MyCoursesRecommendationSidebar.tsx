import React from 'react';
import { ArrowUpRight, CheckCircle2, ShoppingCart, Sparkles } from 'lucide-react';
import { Course } from '../../../../types';
import { RecommendedUICourse } from '../../hooks/useCourseRecommendations';

interface MyCoursesRecommendationSidebarProps {
  recommendedCourses: RecommendedUICourse[];
  onOpenSurvey: () => void;
  onNavigateToCourse: (courseId: string) => void;
  onAddToCart: (course: Course) => void;
  onOpenCart?: () => void;
  isCourseInCart: (courseId: string | number) => boolean;
}

export const MyCoursesRecommendationSidebar: React.FC<MyCoursesRecommendationSidebarProps> = ({
  recommendedCourses,
  onOpenSurvey,
  onNavigateToCourse,
  onAddToCart,
  onOpenCart,
  isCourseInCart,
}) => {
  if (recommendedCourses.length === 0) {
    return null;
  }

  return (
    <aside className="lg:col-span-4 space-y-4">
      <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm sticky top-24 pb-20">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Gợi ý tiếp theo cho bạn</h3>
              <p className="text-[11px] text-slate-500">Dựa trên tiến độ và định hướng học tập</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenSurvey}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-2 py-1 rounded-lg transition-colors cursor-pointer"
            title="Cập nhật mục tiêu học tập"
          >
            <span>Mục tiêu</span>
          </button>
        </div>

        <div className="space-y-4">
          {recommendedCourses.slice(0, 3).map((recCourse) => (
            <div
              key={`sidebar-rec-${recCourse.id}`}
              className="group rounded-xl border border-slate-200 bg-white p-3 hover:border-blue-300 hover:shadow-md transition-all duration-200 flex flex-col gap-2.5"
            >
              {/* Ảnh thumbnail 16:9 */}
              <div
                className="relative aspect-video w-full overflow-hidden rounded-lg bg-slate-900 cursor-pointer"
                onClick={() => onNavigateToCourse(recCourse.id)}
              >
                <img
                  src={recCourse.thumbnail}
                  alt={recCourse.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                {recCourse.badge && (
                  <span className="absolute top-2 left-2 rounded-md bg-amber-500 px-2 py-0.5 text-[9px] font-extrabold text-white uppercase shadow-xs">
                    {recCourse.badge}
                  </span>
                )}
              </div>

              {/* Badge lý do đề xuất */}
              <div className="inline-flex items-center gap-1.5 self-start rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                <Sparkles className="h-3 w-3 shrink-0 text-blue-600" />
                <span className="line-clamp-1">{recCourse.recommendationReason}</span>
              </div>

              {/* Tên khóa học (giới hạn 2 dòng line-clamp-2) */}
              <h4
                onClick={() => onNavigateToCourse(recCourse.id)}
                className="line-clamp-2 text-xs font-bold text-slate-900 hover:text-blue-600 cursor-pointer transition-colors leading-snug"
                title={recCourse.title}
              >
                {recCourse.title}
              </h4>

              {/* Giảng viên & Giá */}
              <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100">
                <span className="truncate text-slate-500 max-w-[55%]">
                  GV: <strong className="text-slate-700 font-semibold">{recCourse.instructor.name}</strong>
                </span>
                <span className="font-extrabold text-slate-900 shrink-0">
                  {recCourse.price === 0 ? (
                    <span className="text-emerald-600 font-extrabold">Miễn phí</span>
                  ) : (
                    `${recCourse.price.toLocaleString('vi-VN')} đ`
                  )}
                </span>
              </div>

              {/* 2 nút hành động nhỏ gọn */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                {isCourseInCart(recCourse.id) ? (
                  <button
                    type="button"
                    onClick={() => onOpenCart?.()}
                    className="flex h-8 items-center justify-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2 text-[11px] font-bold text-blue-700 hover:bg-blue-100 transition-colors"
                    title="Đã có trong giỏ hàng"
                  >
                    <CheckCircle2 className="h-3 w-3 shrink-0" />
                    <span>Trong giỏ</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onAddToCart(recCourse)}
                    className="flex h-8 items-center justify-center gap-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white px-2 text-[11px] font-bold shadow-xs hover:shadow-md transition-all active:scale-95"
                    title="Thêm vào giỏ hàng"
                  >
                    <ShoppingCart className="h-3 w-3 shrink-0" />
                    <span>Thêm giỏ</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onNavigateToCourse(recCourse.id)}
                  className="flex h-8 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-2 text-[11px] font-bold shadow-2xs transition-colors active:scale-95"
                  title="Xem chi tiết khóa học"
                >
                  <span>Chi tiết</span>
                  <ArrowUpRight className="h-3 w-3 shrink-0" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
};
