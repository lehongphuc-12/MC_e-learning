using MC_BE.Core.Entities;
using MC_BE.Core.Enums;
using MC_BE.Features.Courses.Services.Interfaces;
using MC_BE.Features.Learning.DTOs;
using MC_BE.Features.Learning.Repositories.Interfaces;
using MC_BE.Features.Learning.Services.Interfaces;
using MC_BE.Features.Learning.Services.Speaking.Rubrics;
using MC_BE.Shared.Repositories.Interfaces;
using Microsoft.Extensions.Logging;
using EnrollmentEntity = global::MC_BE.Core.Entities.Enrollment;

namespace MC_BE.Features.Learning.Services.Speaking.Submissions;

/// <summary>
/// Giảng viên chấm điểm Rubric, kiểm tra điểm liệt, lưu nhận xét và đồng bộ tiến độ bài học.
/// </summary>
public class GradeSpeakingSubmissionService
{
    private readonly ISpeakingSubmissionRepository _submissionRepository;
    private readonly IGenericRepository<EnrollmentEntity> _enrollmentRepository;
    private readonly IGenericRepository<LessonProgress> _lessonProgressRepository;
    private readonly IUnitOfWork _unitOfWork;
    private readonly ILogger<GradeSpeakingSubmissionService> _logger;
    private readonly IRemedialAssignmentService _remedialAssignments;
    private readonly ILearningProgressService? _learningProgressService;

    public GradeSpeakingSubmissionService(
        ISpeakingSubmissionRepository submissionRepository,
        IGenericRepository<EnrollmentEntity> enrollmentRepository,
        IGenericRepository<LessonProgress> lessonProgressRepository,
        IUnitOfWork unitOfWork,
        ILogger<GradeSpeakingSubmissionService> logger,
        IRemedialAssignmentService remedialAssignments,
        ILearningProgressService? learningProgressService = null)
    {
        _submissionRepository = submissionRepository;
        _enrollmentRepository = enrollmentRepository;
        _lessonProgressRepository = lessonProgressRepository;
        _unitOfWork = unitOfWork;
        _logger = logger;
        _remedialAssignments = remedialAssignments;
        _learningProgressService = learningProgressService;
    }

    public async Task<SpeakingSubmissionResponseDto?> GradeSubmissionAsync(
        int instructorId,
        int submissionId,
        GradeSpeakingSubmissionRequest request)
    {
        try
        {
            if (request.Score < 0 || request.Score > 100)
            {
                throw new ArgumentException("Score must be between 0 and 100.");
            }

            var submission = await _submissionRepository.GetByIdWithDetailsAsync(submissionId);
            if (submission == null) return null;

            var courseInstructorId = submission.Lesson?.Course?.InstructorId
                ?? submission.SpeakingScript?.Course?.InstructorId;

            if (courseInstructorId != instructorId)
            {
                throw new UnauthorizedAccessException("You are not authorized to grade this submission.");
            }

            var isPassed = ManageGradingRubricService.IsPassedScore(request.Score, request.CriterionScores);
            var finalFeedback = ManageGradingRubricService.BuildFeedbackWithRubric(request.Feedback, request.CriterionScores);

            submission.Score = request.Score;
            submission.Feedback = finalFeedback;
            submission.GradedById = instructorId;
            submission.GradedAt = DateTime.UtcNow;
            submission.Status = isPassed ? SpeakingSubmissionStatus.GRADED : SpeakingSubmissionStatus.NEEDS_RESUBMISSION;
            submission.UpdatedAt = DateTime.UtcNow;

            _submissionRepository.Update(submission);

            var remedialScript = submission.SpeakingScript ?? submission.Lesson?.SpeakingScript;
            if (remedialScript?.IsRemedial == true)
            {
                await _remedialAssignments.CompleteSpeakingAttemptAsync(submission.LearnerId, remedialScript.ScriptId, isPassed);
            }
            else if (isPassed && remedialScript != null)
            {
                await _remedialAssignments.RevokeSpeakingRetakeGrantsAsync(submission.LearnerId, remedialScript.ScriptId);
            }

            if (submission.Lesson != null && submission.LessonId.HasValue && !submission.Lesson.IsRemedial && remedialScript?.IsRemedial != true)
            {
                await SyncLessonProgressAsync(submission, isPassed);
            }

            await _unitOfWork.SaveChangesAsync();

            if (isPassed && remedialScript?.IsRemedial != true && _learningProgressService != null)
            {
                var targetCourseId = submission.Lesson?.CourseId ?? submission.SpeakingScript?.CourseId ?? 0;
                if (targetCourseId > 0)
                {
                    await _learningProgressService.GetCourseProgressAsync(submission.LearnerId, targetCourseId);
                }
            }

            return SpeakingDtoMapper.MapSubmissionToResponseDto(submission);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error in GradeSubmissionAsync: {Message}", ex.Message);
            throw;
        }
    }

    private async Task SyncLessonProgressAsync(SpeakingSubmission submission, bool isPassed)
    {
        var enrollment = (await _enrollmentRepository.FindAsync(
            e => e.LearnerId == submission.LearnerId && e.CourseId == submission.Lesson!.CourseId)).FirstOrDefault();
        if (enrollment == null) return;

        var progress = (await _lessonProgressRepository.FindAsync(
            lp => lp.EnrollmentId == enrollment.EnrollmentId && lp.LessonId == submission.LessonId!.Value)).FirstOrDefault();

        if (progress == null)
        {
            await _lessonProgressRepository.AddAsync(new LessonProgress
            {
                EnrollmentId = enrollment.EnrollmentId,
                LessonId = submission.LessonId!.Value,
                Status = isPassed ? LessonProgressStatus.COMPLETED : LessonProgressStatus.IN_PROGRESS,
                IsCompleted = isPassed,
                CompletedAt = isPassed ? DateTime.UtcNow : null,
                LastPositionSeconds = 0,
                TimeSpentSeconds = 0,
                TimeSpentMinutes = 0,
                LastAccessedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            });
        }
        else
        {
            progress.IsCompleted = isPassed;
            progress.Status = isPassed ? LessonProgressStatus.COMPLETED : LessonProgressStatus.IN_PROGRESS;
            progress.CompletedAt = isPassed ? (progress.CompletedAt ?? DateTime.UtcNow) : null;
            progress.UpdatedAt = DateTime.UtcNow;
            _lessonProgressRepository.Update(progress);
        }
    }
}
