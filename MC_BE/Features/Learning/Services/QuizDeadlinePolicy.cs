using MC_BE.Core.Enums;

namespace MC_BE.Features.Learning.Services;

/// <summary>
/// Shared rules for quizzes whose deadline is calculated from a learner's video progress.
/// The deadline is deliberately derived at read time; it is not stored in Quiz.AvailableUntil.
/// </summary>
public static class QuizDeadlinePolicy
{
    public sealed record VideoLesson(int LessonId, int? ModuleId, int OrderIndex);

    public static bool UsesLearnerSpecificDeadline(QuizPurpose purpose) =>
        purpose is QuizPurpose.PRACTICE
            or QuizPurpose.DAILY_PRACTICE
            or QuizPurpose.CHAPTER_ASSESSMENT;

    public static int? ResolveAnchorLessonId(
        QuizPurpose purpose,
        int? lessonId,
        int? moduleId,
        IReadOnlyList<int> orderedModuleIds,
        IReadOnlyList<VideoLesson> videoLessons)
    {
        if (purpose is QuizPurpose.PRACTICE or QuizPurpose.DAILY_PRACTICE)
            return lessonId;

        if (purpose != QuizPurpose.CHAPTER_ASSESSMENT || !moduleId.HasValue)
            return null;

        return videoLessons
            .Where(lesson => lesson.ModuleId == moduleId.Value)
            .OrderBy(lesson => lesson.ModuleId.HasValue && orderedModuleIds.Contains(lesson.ModuleId.Value)
                ? IndexOf(orderedModuleIds, lesson.ModuleId.Value)
                : int.MaxValue)
            .ThenBy(lesson => lesson.OrderIndex)
            .ThenBy(lesson => lesson.LessonId)
            .Select(lesson => (int?)lesson.LessonId)
            .LastOrDefault();
    }

    public static DateTime? ResolveDueAt(
        QuizPurpose purpose,
        DateTime? anchorLessonCompletedAt,
        DateTime? configuredAvailableUntil) =>
        UsesLearnerSpecificDeadline(purpose)
            ? anchorLessonCompletedAt?.AddDays(7)
            : configuredAvailableUntil;

    private static int IndexOf(IReadOnlyList<int> values, int value)
    {
        for (var index = 0; index < values.Count; index++)
            if (values[index] == value) return index;
        return -1;
    }
}
