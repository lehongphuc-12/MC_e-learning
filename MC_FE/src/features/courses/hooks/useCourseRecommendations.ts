import { useMemo } from 'react';
import { Course } from '../../../types';
import { useAuthStore } from '../../../store/useAuthStore';
import {
  mapRecommendedToUICourse,
  useLearnedCoursesQuery,
  useRecommendedCoursesQuery,
} from './useCoursesQuery';

export type RecommendedUICourse = Course & {
  recommendationReason: string;
};

export interface UseCourseRecommendationsOptions {
  top?: number;
  enrolledCourseIds?: Iterable<string | number>;
  isCourseEnrolled?: (courseId: string | number) => boolean;
  catalogCourses?: Course[];
}

/**
 * Custom hook dùng chung cho cả /my-courses và /courses:
 * - Fetch danh sách khóa học gợi ý từ BE
 * - Bổ sung lớp filter an toàn ở client-side để loại bỏ tuyệt đối các khóa học
 *   mà user đã đăng ký / đã mua / đang học / đã hoàn thành / hết hạn.
 */
export function useCourseRecommendations(options: UseCourseRecommendationsOptions = {}) {
  const {
    top = 3,
    enrolledCourseIds,
    isCourseEnrolled,
    catalogCourses,
  } = options;

  const user = useAuthStore((state) => state.user);
  const isAuthenticated = Boolean(user);

  const recommendedQuery = useRecommendedCoursesQuery(top, isAuthenticated);
  const learnedQuery = useLearnedCoursesQuery(isAuthenticated);

  // Tập hợp toàn bộ CourseId đã sở hữu từ API learned-courses + prop truyền vào
  const ownedCourseIdSet = useMemo(() => {
    const ids = new Set<string>();

    if (learnedQuery.data) {
      for (const item of learnedQuery.data) {
        if (item.course?.id) {
          ids.add(String(item.course.id));
        }
      }
    }

    if (enrolledCourseIds) {
      for (const id of enrolledCourseIds) {
        ids.add(String(id));
      }
    }

    return ids;
  }, [learnedQuery.data, enrolledCourseIds]);

  const recommendedCourses = useMemo<RecommendedUICourse[]>(() => {
    const rawRecommendations = recommendedQuery.data || [];
    if (rawRecommendations.length === 0) return [];

    return rawRecommendations
      .filter((rec) => {
        const courseId = String(rec.courseId || rec.id);
        if (ownedCourseIdSet.has(courseId)) return false;
        if (isCourseEnrolled && isCourseEnrolled(courseId)) return false;
        return true;
      })
      .map((rec) => {
        const mapped = mapRecommendedToUICourse(rec);
        const catalogCourse = catalogCourses?.find((c) => String(c.id) === String(mapped.id));

        if (!catalogCourse) return mapped;

        return {
          ...mapped,
          badge: mapped.badge === 'Free' ? 'Free' : catalogCourse.badge,
          previewAvailable: catalogCourse.previewAvailable,
          previewLessonId: catalogCourse.previewLessonId,
          previewLessonTitle: catalogCourse.previewLessonTitle,
          purchasedLearnerCount: catalogCourse.purchasedLearnerCount,
          isBestSeller: catalogCourse.isBestSeller,
        };
      });
  }, [recommendedQuery.data, ownedCourseIdSet, isCourseEnrolled, catalogCourses]);

  return {
    recommendedCourses,
    isLoading: recommendedQuery.isLoading,
    isError: recommendedQuery.isError,
    refetch: recommendedQuery.refetch,
  };
}
