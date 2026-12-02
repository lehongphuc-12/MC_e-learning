import type { CourseLearningProgress, Certificate } from '../../../features/courses/types/learningTypes';
import type { Lesson } from '../../../features/courses/types/lessonTypes';

interface UseCourseCompletionProgressParams {
  orderedLessons: Lesson[];
  completedLessonIds: number[];
  progressData?: CourseLearningProgress | null;
  certificate?: Certificate | null;
}

export function useCourseCompletionProgress({
  orderedLessons,
  completedLessonIds,
  progressData,
  certificate,
}: UseCourseCompletionProgressParams) {
  const totalLessonCount = orderedLessons.length;

  const completionPercentage =
    progressData != null
      ? Math.round(progressData.completionPercentage)
      : totalLessonCount > 0
      ? Math.round((completedLessonIds.length / totalLessonCount) * 100)
      : 0;

  const isCourseFullyCompleted = Boolean(
    certificate ||
      progressData?.certificateCode ||
      (progressData?.isCompleted && completionPercentage >= 100)
  );

  return {
    totalLessonCount,
    completionPercentage,
    isCourseFullyCompleted,
  };
}
