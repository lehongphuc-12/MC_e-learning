using MC_BE.Features.Learning.DTOs;
using MC_BE.Features.Learning.Services.Interfaces;
using MC_BE.Features.Learning.Services.Progress;

namespace MC_BE.Features.Learning.Services;

/// <summary>
/// Facade điều phối ILearningProgressService sang các service chuyên biệt trong folder Progress/.
/// </summary>
public class LearningProgressService : ILearningProgressService
{
    private readonly CalculateCourseProgressService _calculateService;
    private readonly UpdateLessonProgressService _updateService;
    private readonly ICourseCompletionSummaryService _completionSummaryService;

    public LearningProgressService(
        CalculateCourseProgressService calculateService,
        UpdateLessonProgressService updateService,
        ICourseCompletionSummaryService completionSummaryService)
    {
        _calculateService = calculateService;
        _updateService = updateService;
        _completionSummaryService = completionSummaryService;
    }

    public Task<CourseLearningProgressDto?> GetCourseProgressAsync(int learnerId, int courseId)
        => _calculateService.GetCourseProgressAsync(learnerId, courseId);

    public Task<CourseLearningProgressDto?> UpdateLessonProgressAsync(int learnerId, int lessonId, UpdateLessonProgressRequest request)
        => _updateService.UpdateLessonProgressAsync(learnerId, lessonId, request);

    public Task<List<ActivityLogDto>> GetRecentActivitiesAsync(int learnerId, int limit = 10)
        => _calculateService.GetRecentActivitiesAsync(learnerId, limit);

    public Task<LearningStreakDto> GetLearningStreakAsync(int learnerId)
        => _calculateService.GetLearningStreakAsync(learnerId);

    public async Task<CourseCompletionSummaryDto?> GetCourseCompletionSummaryAsync(int learnerId, int courseId)
    {
        var progress = await GetCourseProgressAsync(learnerId, courseId);
        return await _completionSummaryService.GetCourseCompletionSummaryAsync(learnerId, courseId, progress);
    }
}
