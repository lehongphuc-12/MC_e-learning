using MC_BE.Core.Entities;
using MC_BE.Core.Enums;
using MC_BE.Features.Courses.Services.Interfaces;
using MC_BE.Features.Learning.Services.Interfaces;
using MC_BE.Shared.Repositories.Interfaces;
using EnrollmentEntity = global::MC_BE.Core.Entities.Enrollment;

namespace MC_BE.Features.Learning.Services.Certificate;

/// <summary>
/// Kiểm tra điều kiện cấp chứng chỉ (quyền truy cập khóa học, tỷ lệ hoàn thành bài học, validator).
/// </summary>
public class CheckCertificateEligibilityService
{
    private readonly IGenericRepository<Lesson> _lessonRepository;
    private readonly IGenericRepository<LessonProgress> _progressRepository;
    private readonly ICourseLearningAccessService _courseAccess;
    private readonly ILearningAccessService _access;
    private readonly ICourseCompletionValidator? _completionValidator;

    public CheckCertificateEligibilityService(
        IGenericRepository<Lesson> lessonRepository,
        IGenericRepository<LessonProgress> progressRepository,
        ICourseLearningAccessService courseAccess,
        ILearningAccessService access,
        ICourseCompletionValidator? completionValidator = null)
    {
        _lessonRepository = lessonRepository;
        _progressRepository = progressRepository;
        _courseAccess = courseAccess;
        _access = access;
        _completionValidator = completionValidator;
    }

    public async Task EnsureEligibleAsync(int learnerId, int courseId, EnrollmentEntity enrollment)
    {
        if (!await _courseAccess.CanAccessCourseAsync(courseId, learnerId, isAdmin: false))
        {
            throw new InvalidOperationException("Khóa học đã hết hạn; không thể cấp chứng chỉ mới.");
        }

        var totalLessons = (await _lessonRepository.FindAsync(
            l => l.CourseId == courseId && l.Status == LessonStatus.ACTIVE)).Count();

        var completedLessons = (await _progressRepository.FindAsync(
            lp => lp.EnrollmentId == enrollment.EnrollmentId &&
                  (lp.IsCompleted || lp.Status == LessonProgressStatus.COMPLETED))).Count();

        var completionPercentage = totalLessons > 0
            ? Math.Round((decimal)completedLessons / totalLessons * 100, 2)
            : 0m;

        if (totalLessons > 0 && completedLessons < totalLessons && enrollment.CompletionPercentage < 100.00m)
        {
            throw new InvalidOperationException($"Cannot issue certificate. Course completion is only {completionPercentage}%.");
        }

        if (_completionValidator != null)
        {
            var eligibility = await _completionValidator.ValidateCertificateEligibilityAsync(learnerId, courseId);
            if (!eligibility.IsEligible)
            {
                throw new InvalidOperationException(eligibility.Reason ?? "Course requirements are incomplete.");
            }
        }
        else
        {
            var access = await _access.CheckCertificateAsync(learnerId, courseId);
            if (!access.Allowed)
            {
                throw new InvalidOperationException(access.Reason ?? "Course requirements are incomplete.");
            }
        }
    }
}
