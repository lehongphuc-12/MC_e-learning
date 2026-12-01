using MC_BE.Core.Enums;
using MC_BE.Features.Learning.DTOs;
using MC_BE.Features.Learning.Services.Interfaces;
using MC_BE.Features.Learning.Services.Speaking.Rubrics;
using MC_BE.Shared.Data;
using Microsoft.EntityFrameworkCore;

namespace MC_BE.Features.Learning.Services.Progress;

/// <summary>
/// Tổng hợp báo cáo kết quả hành trình khóa học (Overview, Before/After, Rubric Breakdown, Feedback Timeline).
/// </summary>
public class CourseCompletionSummaryService : ICourseCompletionSummaryService
{
    private readonly SmartMcDbContext _db;

    public CourseCompletionSummaryService(SmartMcDbContext db)
    {
        _db = db;
    }

    public async Task<CourseCompletionSummaryDto?> GetCourseCompletionSummaryAsync(
        int learnerId,
        int courseId,
        CourseLearningProgressDto? progress = null)
    {
        var enrollment = await _db.Enrollments.AsNoTracking()
            .Include(e => e.Course)
            .Where(e => e.LearnerId == learnerId && e.CourseId == courseId && e.Status != "PENDING_PAYMENT")
            .OrderByDescending(e => e.Status == "ACTIVE")
            .ThenByDescending(e => e.EnrolledAt ?? e.CreatedAt)
            .ThenByDescending(e => e.EnrollmentId)
            .FirstOrDefaultAsync();

        if (enrollment == null) return null;

        var currentProgress = progress?.CompletionPercentage ?? enrollment.CompletionPercentage;

        var certificate = await _db.Certificates.AsNoTracking()
            .Where(c => c.EnrollmentId == enrollment.EnrollmentId && c.Status == "ACTIVE")
            .OrderByDescending(c => c.IssuedAt)
            .FirstOrDefaultAsync();

        bool isUnlocked = (progress != null && progress.IsCompleted) ||
                          certificate != null ||
                          currentProgress >= 100.00m;

        if (!isUnlocked)
        {
            return new CourseCompletionSummaryDto
            {
                IsUnlocked = false,
                CurrentProgress = currentProgress,
                Message = "Hoàn thành 100% khóa học để mở khóa Báo cáo tổng kết hành trình"
            };
        }

        var remedialRecipients = await _db.RemedialAssignmentRecipients.AsNoTracking()
            .Include(r => r.Assignment)
            .Where(r => r.StudentId == learnerId && r.Assignment.CourseId == courseId)
            .ToListAsync();

        int remedialCount = remedialRecipients.Count;
        int passedRemedialCount = remedialRecipients.Count(r => r.Status == "COMPLETED" || r.CompletedAt != null);

        var submissions = await _db.SpeakingSubmissions.AsNoTracking()
            .Include(s => s.Lesson)
            .Include(s => s.SpeakingScript!)
                .ThenInclude(sc => sc.RubricCriteria)
            .Where(s => s.LearnerId == learnerId &&
                ((s.Lesson != null && s.Lesson.CourseId == courseId) ||
                 (s.SpeakingScript != null && s.SpeakingScript.CourseId == courseId)))
            .OrderBy(s => s.SubmittedAt)
            .ToListAsync();

        var parsedSubmissions = submissions.Select(s =>
        {
            var script = s.SpeakingScript ?? s.Lesson?.SpeakingScript;
            var lesson = s.Lesson;
            var title = !string.IsNullOrWhiteSpace(script?.Title)
                ? script.Title
                : (!string.IsNullOrWhiteSpace(lesson?.Title) ? lesson.Title : "Bài luyện nói");

            var scope = (script?.Scope ?? (lesson != null ? SpeakingScope.LESSON : SpeakingScope.FINAL)).ToString();
            bool isRemedial = (script?.IsRemedial ?? false) || (lesson?.IsRemedial ?? false);

            var (cleanFeedback, criterionScores) = ManageGradingRubricService.ParseFeedbackAndRubric(s.Feedback);

            if (criterionScores.Count == 0 && s.Score.HasValue)
            {
                criterionScores = (script?.RubricCriteria != null && script.RubricCriteria.Count > 0)
                    ? script.RubricCriteria.Select(r => new SubmissionCriterionScoreDto
                    {
                        Code = r.Code,
                        Name = r.Name,
                        WeightPercentage = r.WeightPercentage,
                        Score = s.Score.Value,
                        Feedback = null
                    }).ToList()
                    : ManageGradingRubricService.DefaultResponseCriteria.Select(r => new SubmissionCriterionScoreDto
                    {
                        Code = r.Code,
                        Name = r.Name,
                        WeightPercentage = r.WeightPercentage,
                        Score = s.Score.Value,
                        Feedback = null
                    }).ToList();
            }

            bool isGraded = s.Score.HasValue &&
                            (s.Status == SpeakingSubmissionStatus.GRADED ||
                             s.Status == SpeakingSubmissionStatus.NEEDS_RESUBMISSION ||
                             s.Score.Value > 0);

            return new
            {
                Submission = s,
                Title = title,
                Scope = scope,
                IsRemedial = isRemedial,
                CleanFeedback = cleanFeedback,
                CriterionScores = criterionScores,
                IsGraded = isGraded
            };
        }).ToList();

        if (remedialCount == 0)
        {
            var remedialSubs = parsedSubmissions.Where(x => x.IsRemedial).ToList();
            if (remedialSubs.Count > 0)
            {
                remedialCount = remedialSubs.Count;
                passedRemedialCount = remedialSubs.Count(x => x.Submission.Score.HasValue && x.Submission.Score.Value >= 80);
            }
        }

        var gradedList = parsedSubmissions.Where(x => x.IsGraded).OrderBy(x => x.Submission.SubmittedAt).ToList();

        double finalScore = gradedList.Count > 0
            ? Math.Round((double)gradedList.Average(x => x.Submission.Score!.Value), 1)
            : 0.0;

        string journeySummaryText = remedialCount > 0
            ? $"Bạn từng nhận {remedialCount} bài tập bổ trợ để khắc phục điểm yếu, nhưng đã hoàn thành xuất sắc để đạt trạng thái An toàn với điểm tổng kết {finalScore}/100."
            : "Phong độ ổn định: Bạn đã duy trì trạng thái An toàn (Xanh) xuyên suốt 100% lộ trình khóa học.";

        var overview = new CourseCompletionOverviewDto
        {
            CourseId = courseId,
            CourseTitle = enrollment.Course?.Title ?? progress?.CourseTitle ?? string.Empty,
            CompletedAt = certificate?.IssuedAt ?? enrollment.UpdatedAt,
            FinalScore = finalScore,
            CertificateId = certificate?.CertificateId,
            CertificateUrl = certificate?.CertificateUrl,
            RemedialCount = remedialCount,
            PassedRemedialCount = passedRemedialCount,
            JourneySummaryText = journeySummaryText
        };

        BeforeAfterComparisonDto? beforeAfterComparison = null;
        var comparisonCandidates = gradedList.Where(x => !x.IsRemedial).ToList();
        if (comparisonCandidates.Count == 0) comparisonCandidates = gradedList;

        if (comparisonCandidates.Count > 0)
        {
            var initial = comparisonCandidates.First();
            var final = comparisonCandidates.LastOrDefault(x => x.Scope == "FINAL") ?? comparisonCandidates.Last();

            beforeAfterComparison = new BeforeAfterComparisonDto
            {
                InitialSubmission = new SubmissionComparisonItemDto
                {
                    SubmissionId = initial.Submission.SubmissionId,
                    AssignmentTitle = initial.Title,
                    Scope = initial.Scope,
                    SubmittedAt = initial.Submission.SubmittedAt,
                    AudioUrl = initial.Submission.AudioUrl,
                    Score = (double)initial.Submission.Score!.Value,
                    InstructorFeedback = initial.CleanFeedback ?? string.Empty
                },
                FinalSubmission = new SubmissionComparisonItemDto
                {
                    SubmissionId = final.Submission.SubmissionId,
                    AssignmentTitle = final.Title,
                    Scope = final.Scope,
                    SubmittedAt = final.Submission.SubmittedAt,
                    AudioUrl = final.Submission.AudioUrl,
                    Score = (double)final.Submission.Score!.Value,
                    InstructorFeedback = final.CleanFeedback ?? string.Empty
                }
            };
        }

        var scoreTimeline = gradedList.Select(x => new ScoreTimelineItemDto
        {
            SubmissionId = x.Submission.SubmissionId,
            Title = x.Title,
            Scope = x.Scope,
            IsRemedial = x.IsRemedial,
            Score = (double)x.Submission.Score!.Value,
            SubmittedAt = x.Submission.SubmittedAt
        }).ToList();

        var criterionScoresMap = new Dictionary<string, List<double>>();
        foreach (var item in gradedList)
        {
            foreach (var crit in item.CriterionScores)
            {
                var criterionName = !string.IsNullOrWhiteSpace(crit.Name) ? crit.Name.Trim() : crit.Code.Trim();
                if (string.IsNullOrEmpty(criterionName)) continue;

                if (!criterionScoresMap.TryGetValue(criterionName, out var scoreList))
                {
                    scoreList = new List<double>();
                    criterionScoresMap[criterionName] = scoreList;
                }
                scoreList.Add((double)crit.Score);
            }
        }

        var rubricBreakdown = criterionScoresMap.Select(kvp =>
        {
            var initialScore = Math.Round(kvp.Value.First(), 1);
            var lastScore = Math.Round(kvp.Value.Last(), 1);
            return new RubricBreakdownItemDto
            {
                CriterionName = kvp.Key,
                InitialScore = initialScore,
                FinalScore = lastScore,
                MaxScore = 100.0,
                ImprovementDelta = Math.Round(lastScore - initialScore, 1)
            };
        }).ToList();

        var feedbackTimeline = parsedSubmissions
            .Where(x => !string.IsNullOrWhiteSpace(x.CleanFeedback))
            .OrderBy(x => x.Submission.GradedAt ?? x.Submission.SubmittedAt)
            .Select(x => new FeedbackTimelineItemDto
            {
                SubmissionId = x.Submission.SubmissionId,
                AssignmentTitle = x.Title,
                IsRemedial = x.IsRemedial,
                Score = x.Submission.Score.HasValue ? (double?)x.Submission.Score.Value : null,
                InstructorFeedback = x.CleanFeedback!,
                GradedAt = x.Submission.GradedAt ?? x.Submission.SubmittedAt
            }).ToList();

        return new CourseCompletionSummaryDto
        {
            IsUnlocked = true,
            CurrentProgress = 100.00m,
            Message = "Báo cáo tổng kết hành trình khóa học",
            Overview = overview,
            BeforeAfterComparison = beforeAfterComparison,
            GrowthMetrics = new GrowthMetricsDto
            {
                ScoreTimeline = scoreTimeline,
                RubricBreakdown = rubricBreakdown
            },
            FeedbackTimeline = feedbackTimeline
        };
    }
}
