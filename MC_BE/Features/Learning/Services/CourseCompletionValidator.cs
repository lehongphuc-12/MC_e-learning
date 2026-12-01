using System.Text.Json;
using MC_BE.Core.Enums;
using MC_BE.Features.Learning.Services.Interfaces;
using MC_BE.Shared.Data;
using Microsoft.EntityFrameworkCore;

namespace MC_BE.Features.Learning.Services;

/// <summary>
/// Checks dynamic course completion requirements for certificate eligibility:
/// 1) 100% of active non-remedial lessons completed;
/// 2) All required final quizzes passed (auto-passed if the course has none);
/// 3) All final speaking scripts passed (auto-passed if the course has none).
/// </summary>
public class CourseCompletionValidator : ICourseCompletionValidator
{
    private readonly SmartMcDbContext _db;

    public CourseCompletionValidator(SmartMcDbContext db)
    {
        _db = db;
    }

    public async Task<(bool IsEligible, string? Reason)> ValidateCertificateEligibilityAsync(int learnerId, int courseId)
    {
        var now = DateTime.UtcNow;

        var enrollments = await _db.Enrollments.AsNoTracking()
            .Where(e => e.LearnerId == learnerId && e.CourseId == courseId && e.Status != "PENDING_PAYMENT")
            .Select(e => new { e.EnrollmentId, e.ExpiresAt })
            .ToListAsync();

        if (enrollments.Count == 0)
        {
            return (false, "Cần có đăng ký khóa học hợp lệ.");
        }

        if (!enrollments.Any(e => !e.ExpiresAt.HasValue || e.ExpiresAt.Value > now))
        {
            return (false, "Khóa học đã hết hạn; không thể cấp chứng chỉ mới.");
        }

        var enrollmentIds = enrollments.Select(e => e.EnrollmentId).ToList();

        // Condition 1: 100% active non-remedial lessons completed
        var requiredLessonIds = await _db.Lessons.AsNoTracking()
            .Where(l => l.CourseId == courseId && l.Status == LessonStatus.ACTIVE && !l.IsRemedial)
            .Select(l => l.LessonId)
            .ToListAsync();

        if (requiredLessonIds.Count > 0)
        {
            var completedLessonIds = (await _db.LessonProgresses.AsNoTracking()
                .Where(lp => enrollmentIds.Contains(lp.EnrollmentId)
                    && requiredLessonIds.Contains(lp.LessonId)
                    && (lp.IsCompleted || lp.Status == LessonProgressStatus.COMPLETED))
                .Select(lp => lp.LessonId)
                .Distinct()
                .ToListAsync()).ToHashSet();

            if (requiredLessonIds.Any(id => !completedLessonIds.Contains(id)))
            {
                return (false, "Vui lòng hoàn thành tất cả bài học bắt buộc trong khóa học trước.");
            }
        }

        // Condition 2: Dynamic Final Quizzes check (auto-pass if course has no final quiz)
        var finalQuizIds = await _db.Quizzes.AsNoTracking()
            .Where(q =>
                q.Purpose == QuizPurpose.FINAL_ASSESSMENT &&
                !q.IsRemedial &&
                (q.CourseId == courseId || (q.LessonId.HasValue && requiredLessonIds.Contains(q.LessonId.Value))) &&
                (q.Status == QuizStatus.ACTIVE ||
                 (q.Status == QuizStatus.INACTIVE && q.AvailableUntil.HasValue && q.AvailableUntil.Value <= now)))
            .Select(q => q.QuizId)
            .Distinct()
            .ToListAsync();

        if (finalQuizIds.Count > 0)
        {
            var passedFinalQuizIds = (await _db.QuizAttempts.AsNoTracking()
                .Where(a =>
                    a.UserId == learnerId &&
                    finalQuizIds.Contains(a.QuizId) &&
                    a.ResultStatus == QuizAttemptStatus.PASSED)
                .Select(a => a.QuizId)
                .Distinct()
                .ToListAsync()).ToHashSet();

            if (finalQuizIds.Any(id => !passedFinalQuizIds.Contains(id)))
            {
                return (false, "Vui lòng hoàn thành và đạt bài kiểm tra trắc nghiệm cuối khóa trước.");
            }
        }

        // Condition 3: Dynamic Final Speaking check (auto-pass if course has no final speaking)
        var finalSpeakingScripts = await _db.SpeakingScripts.AsNoTracking()
            .Where(s =>
                s.CourseId == courseId &&
                s.Scope == SpeakingScope.FINAL &&
                !s.IsRemedial)
            .Select(s => new { s.ScriptId, s.LessonId, s.PassingScore })
            .ToListAsync();

        if (finalSpeakingScripts.Count > 0)
        {
            var scriptIds = finalSpeakingScripts.Select(s => s.ScriptId).ToList();
            var scriptLessonIds = finalSpeakingScripts
                .Where(s => s.LessonId.HasValue)
                .Select(s => s.LessonId!.Value)
                .ToList();

            var gradedSubmissions = await _db.SpeakingSubmissions.AsNoTracking()
                .Where(sub =>
                    sub.LearnerId == learnerId &&
                    sub.Status == SpeakingSubmissionStatus.GRADED &&
                    sub.Score.HasValue &&
                    ((sub.ScriptId.HasValue && scriptIds.Contains(sub.ScriptId.Value)) ||
                     (sub.LessonId.HasValue && scriptLessonIds.Contains(sub.LessonId.Value))))
                .Select(sub => new { sub.ScriptId, sub.LessonId, sub.Score, sub.Feedback })
                .ToListAsync();

            foreach (var script in finalSpeakingScripts)
            {
                var threshold = script.PassingScore > 0 ? script.PassingScore : 80m;
                var passed = gradedSubmissions.Any(sub =>
                    (sub.ScriptId == script.ScriptId || (script.LessonId.HasValue && sub.LessonId == script.LessonId.Value)) &&
                    sub.Score!.Value >= threshold &&
                    !HasZeroCriterionScore(sub.Feedback));

                if (!passed)
                {
                    return (false, "Vui lòng hoàn thành và đạt bài thi nói cuối khóa trước.");
                }
            }
        }

        return (true, null);
    }

    private static bool HasZeroCriterionScore(string? feedback)
    {
        if (string.IsNullOrWhiteSpace(feedback)) return false;
        const string marker = "<!--RUBRIC_SCORES:";
        var idx = feedback.IndexOf(marker, StringComparison.Ordinal);
        if (idx < 0) return false;

        var start = idx + marker.Length;
        var end = feedback.IndexOf("-->", start, StringComparison.Ordinal);
        if (end < 0) return false;

        try
        {
            var json = feedback[start..end];
            using var doc = JsonDocument.Parse(json);
            if (doc.RootElement.ValueKind != JsonValueKind.Array) return false;

            foreach (var item in doc.RootElement.EnumerateArray())
            {
                if (item.TryGetProperty("score", out var scoreProp) && scoreProp.TryGetDecimal(out var val) && val <= 0)
                {
                    return true;
                }
                if (item.TryGetProperty("Score", out var pascalScoreProp) && pascalScoreProp.TryGetDecimal(out var pascalVal) && pascalVal <= 0)
                {
                    return true;
                }
            }
        }
        catch
        {
            // Ignore malformed rubric metadata
        }

        return false;
    }
}
