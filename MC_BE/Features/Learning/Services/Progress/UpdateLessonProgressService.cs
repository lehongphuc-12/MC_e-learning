using MC_BE.Core.Entities;
using MC_BE.Core.Enums;
using MC_BE.Features.Courses.Services.Interfaces;
using MC_BE.Features.Learning.DTOs;
using MC_BE.Features.Learning.Services.Interfaces;
using MC_BE.Shared.Data;
using MC_BE.Shared.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;
using EnrollmentEntity = global::MC_BE.Core.Entities.Enrollment;

namespace MC_BE.Features.Learning.Services.Progress;

/// <summary>
/// Cập nhật tiến độ học từng bài (LessonProgress) và tự động cấp chứng chỉ khi đạt 100%.
/// </summary>
public class UpdateLessonProgressService
{
    private readonly IGenericRepository<EnrollmentEntity> _enrollmentRepository;
    private readonly IGenericRepository<Lesson> _lessonRepository;
    private readonly IGenericRepository<LessonProgress> _progressRepository;
    private readonly IUnitOfWork _unitOfWork;
    private readonly ICertificateService _certificateService;
    private readonly ICourseLearningAccessService _courseAccess;
    private readonly ILearningAccessService _access;
    private readonly IRemedialAssignmentService _remedialAssignments;
    private readonly CalculateCourseProgressService _calculateProgressService;
    private readonly SmartMcDbContext _db;

    public UpdateLessonProgressService(
        IGenericRepository<EnrollmentEntity> enrollmentRepository,
        IGenericRepository<Lesson> lessonRepository,
        IGenericRepository<LessonProgress> progressRepository,
        IUnitOfWork unitOfWork,
        ICertificateService certificateService,
        ICourseLearningAccessService courseAccess,
        ILearningAccessService access,
        IRemedialAssignmentService remedialAssignments,
        CalculateCourseProgressService calculateProgressService,
        SmartMcDbContext db)
    {
        _enrollmentRepository = enrollmentRepository;
        _lessonRepository = lessonRepository;
        _progressRepository = progressRepository;
        _unitOfWork = unitOfWork;
        _certificateService = certificateService;
        _courseAccess = courseAccess;
        _access = access;
        _remedialAssignments = remedialAssignments;
        _calculateProgressService = calculateProgressService;
        _db = db;
    }

    public async Task<CourseLearningProgressDto?> UpdateLessonProgressAsync(
        int learnerId,
        int lessonId,
        UpdateLessonProgressRequest request)
    {
        var lesson = await _lessonRepository.GetByIdAsync(lessonId);
        if (lesson == null) return null;
        if (!await _courseAccess.CanAccessCourseAsync(lesson.CourseId, learnerId, isAdmin: false)) return null;
        if (lesson.IsRemedial && !await _remedialAssignments.CanAccessContentAsync(learnerId, "LESSON", lessonId)) return null;

        var now = DateTime.UtcNow;
        var enrollment = await _enrollmentRepository.GetQueryable()
            .Include(e => e.LessonProgresses)
            .Where(e =>
                e.LearnerId == learnerId &&
                e.CourseId == lesson.CourseId &&
                (e.Status == "ACTIVE" || e.Status == "COMPLETED") &&
                (!e.ExpiresAt.HasValue || e.ExpiresAt.Value > now))
            .OrderByDescending(e => e.Status == "ACTIVE")
            .ThenByDescending(e => e.EnrolledAt ?? e.CreatedAt)
            .ThenByDescending(e => e.EnrollmentId)
            .FirstOrDefaultAsync();

        if (enrollment == null) return null;

        var decision = await _access.CheckLessonAsync(learnerId, lessonId);
        if (!decision.Allowed) throw new InvalidOperationException(decision.Reason ?? "Lesson locked.");

        var progress = (await _progressRepository.FindAsync(
            lp => lp.EnrollmentId == enrollment.EnrollmentId && lp.LessonId == lessonId)).FirstOrDefault();

        bool isNew = progress == null;
        if (progress == null)
        {
            progress = new LessonProgress
            {
                EnrollmentId = enrollment.EnrollmentId,
                LessonId = lessonId,
                Status = LessonProgressStatus.NOT_STARTED,
                IsCompleted = false,
                LastPositionSeconds = 0,
                TimeSpentSeconds = 0,
                TimeSpentMinutes = 0,
                LastAccessedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            await _progressRepository.AddAsync(progress);
        }

        var videoAntiCheatEnabled = MC_BE.Features.Admin.Services.AdminStatsService.CurrentSettings.VideoAntiCheatEnabled;

        if (request.LastPositionSeconds.HasValue)
        {
            var requestedPos = Math.Max(0, request.LastPositionSeconds.Value);
            if (videoAntiCheatEnabled && lesson.LessonType == LessonType.VIDEO && !progress.IsCompleted)
            {
                var elapsedReal = isNew ? 15.0 : Math.Max(0, (now - progress.UpdatedAt).TotalSeconds);
                var maxAllowedPos = progress.LastPositionSeconds + Math.Max(10, (int)Math.Ceiling(Math.Min(90, elapsedReal * 2.5)));
                progress.LastPositionSeconds = Math.Min(requestedPos, maxAllowedPos);
            }
            else
            {
                progress.LastPositionSeconds = requestedPos;
            }
        }

        if (request.TimeSpentSeconds.HasValue)
        {
            var requestedTime = Math.Max(0, request.TimeSpentSeconds.Value);
            if (videoAntiCheatEnabled && lesson.LessonType == LessonType.VIDEO)
            {
                var elapsedReal = isNew ? 15.0 : Math.Max(0, (now - progress.UpdatedAt).TotalSeconds);
                var maxAllowedDelta = Math.Max(5, (int)Math.Ceiling(Math.Min(60, elapsedReal * 2.5)));
                var cappedTime = Math.Min(requestedTime, progress.TimeSpentSeconds + maxAllowedDelta);
                progress.TimeSpentSeconds = Math.Max(progress.TimeSpentSeconds, cappedTime);
            }
            else
            {
                progress.TimeSpentSeconds = Math.Max(progress.TimeSpentSeconds, requestedTime);
            }
            progress.TimeSpentMinutes = progress.TimeSpentSeconds / 60;
        }

        if (request.IsCompleted.HasValue)
        {
            if (videoAntiCheatEnabled && request.IsCompleted.Value && lesson.LessonType == LessonType.VIDEO && !progress.IsCompleted)
            {
                var minRequiredSeconds = lesson.DurationMinutes > 0
                    ? (int)Math.Floor(lesson.DurationMinutes * 60 * 0.85)
                    : 10;

                if (progress.TimeSpentSeconds < minRequiredSeconds || progress.LastPositionSeconds < minRequiredSeconds)
                {
                    var hasPassedSpeaking = await _db.SpeakingSubmissions.AsNoTracking()
                        .AnyAsync(s => s.LearnerId == learnerId &&
                                       s.Status == SpeakingSubmissionStatus.GRADED &&
                                       s.Score.HasValue && s.Score.Value >= 80 &&
                                       (s.LessonId == lessonId ||
                                        _db.SpeakingScripts.Any(sc => sc.ScriptId == s.ScriptId && sc.LessonId == lessonId)));

                    if (!hasPassedSpeaking)
                    {
                        throw new InvalidOperationException("Bạn chưa xem đủ thời lượng video để hoàn thành bài học này.");
                    }
                }
            }

            progress.IsCompleted = request.IsCompleted.Value;
            if (request.IsCompleted.Value)
            {
                progress.Status = LessonProgressStatus.COMPLETED;
                progress.CompletedAt ??= DateTime.UtcNow;
            }
            else
            {
                progress.Status = LessonProgressStatus.IN_PROGRESS;
                progress.CompletedAt = null;
            }
        }

        progress.LastAccessedAt = DateTime.UtcNow;
        progress.UpdatedAt = DateTime.UtcNow;

        await _unitOfWork.SaveChangesAsync();
        if (lesson.IsRemedial && request.IsCompleted == true)
        {
            await _remedialAssignments.CompleteLessonAsync(learnerId, lessonId);
        }

        var allLessonIds = (await _lessonRepository.FindAsync(
            l => l.CourseId == lesson.CourseId && l.Status == LessonStatus.ACTIVE && !l.IsRemedial))
            .Select(l => l.LessonId)
            .ToList();

        var completedCount = (await _progressRepository.FindAsync(
            lp => lp.EnrollmentId == enrollment.EnrollmentId &&
                  allLessonIds.Contains(lp.LessonId) &&
                  (lp.IsCompleted || lp.Status == LessonProgressStatus.COMPLETED))).Count();

        var newPercentage = await _calculateProgressService.CalculateCompletionPercentageAsync(
            learnerId,
            lesson.CourseId,
            allLessonIds,
            completedCount,
            allLessonIds.Count);

        enrollment.CompletionPercentage = newPercentage;
        enrollment.UpdatedAt = DateTime.UtcNow;
        await _unitOfWork.SaveChangesAsync();

        if (newPercentage >= 100.00m)
        {
            var certAccess = await _access.CheckCertificateAsync(learnerId, lesson.CourseId);
            if (certAccess.Allowed)
            {
                try
                {
                    await _certificateService.IssueCertificateAsync(learnerId, lesson.CourseId);
                }
                catch
                {
                    // Ignore certificate auto-issue errors during progress update
                }
            }
        }

        return await _calculateProgressService.GetCourseProgressAsync(learnerId, lesson.CourseId);
    }
}
