using MC_BE.Features.Learning.DTOs;

namespace MC_BE.Features.Learning.Services.Interfaces;

public interface ICourseCompletionSummaryService
{
    Task<CourseCompletionSummaryDto?> GetCourseCompletionSummaryAsync(
        int learnerId,
        int courseId,
        CourseLearningProgressDto? progress = null);
}
