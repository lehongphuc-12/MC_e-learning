import React from 'react';
import { SlidersHorizontal, Sparkles } from 'lucide-react';
import { Course } from '../../../../types';
import { CourseCard } from '../../../../components/common/CourseCard';
import { RecommendedUICourse } from '../../hooks/useCourseRecommendations';

interface CatalogRecommendationBannerProps {
  recommendedCourses: RecommendedUICourse[];
  wishlistCourseIds: string[];
  onOpenSurvey: () => void;
  onSelectCourse: (course: Course) => void;
  onPreviewVideo: (course: Course) => void;
  onToggleWishlist: (courseId: string) => void;
  onAddToCart: (course: Course) => void;
  onOpenCart: () => void;
  onContinuePayment: (course: Course) => void;
  onGoToCourse: (course: Course) => void;
  isCourseInCart: (courseId: string | number) => boolean;
  isCourseEnrolled: (courseId: string | number) => boolean;
  isCoursePendingPayment: (courseId: string | number) => boolean;
}

export const CatalogRecommendationBanner: React.FC<CatalogRecommendationBannerProps> = ({
  recommendedCourses,
  wishlistCourseIds,
  onOpenSurvey,
  onSelectCourse,
  onPreviewVideo,
  onToggleWishlist,
  onAddToCart,
  onOpenCart,
  onContinuePayment,
  onGoToCourse,
  isCourseInCart,
  isCourseEnrolled,
  isCoursePendingPayment,
}) => {
  if (recommendedCourses.length === 0) {
    return null;
  }

  return (
    <section className="border-t border-slate-200/80 pt-8 mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100 shadow-2xs">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              Gợi ý dành riêng cho bạn
            </h2>
            <p className="text-xs text-slate-500">
              Dựa trên tiến độ học tập và kỹ năng cần cải thiện của bạn
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenSurvey}
          className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 shadow-2xs hover:bg-blue-100 transition-colors cursor-pointer"
          title="Thay đổi mục tiêu để cập nhật khóa học gợi ý"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-blue-600" />
          <span>Cập nhật mục tiêu học tập</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {recommendedCourses.map((course) => (
          <CourseCard
            key={`rec-${course.id}`}
            idPrefix="recommended-card"
            course={course}
            recommendationReason={course.recommendationReason}
            isWishlisted={wishlistCourseIds.includes(course.id)}
            onSelect={onSelectCourse}
            onPreview={onPreviewVideo}
            onToggleWishlist={onToggleWishlist}
            onAddToCart={onAddToCart}
            showCartButton={true}
            isInCart={isCourseInCart(course.id)}
            isEnrolled={isCourseEnrolled(course.id)}
            isPendingPayment={isCoursePendingPayment(course.id)}
            onOpenCart={onOpenCart}
            onContinuePayment={onContinuePayment}
            onGoToCourse={onGoToCourse}
          />
        ))}
      </div>
    </section>
  );
};
