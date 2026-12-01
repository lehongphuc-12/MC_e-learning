using System.Text.RegularExpressions;
using MC_BE.Core.Entities;
using MC_BE.Core.Enums;
using MC_BE.Features.Learning.DTOs;
using MC_BE.Features.Learning.Services.Speaking.Rubrics;

namespace MC_BE.Features.Learning.Services.Speaking;

internal static class SpeakingDtoMapper
{
    public static SpeakingScriptDto MapScriptToDto(SpeakingScript script)
    {
        var course = script.Course ?? script.Lesson?.Course;
        var module = script.Module ?? script.Lesson?.Module;

        return new SpeakingScriptDto
        {
            ScriptId = script.ScriptId,
            CourseId = script.CourseId != 0 ? script.CourseId : (course?.CourseId ?? 0),
            CourseTitle = course?.Title ?? string.Empty,
            Scope = script.Scope.ToString(),
            ModuleId = script.ModuleId ?? module?.ModuleId,
            ChapterId = script.ModuleId ?? module?.ModuleId,
            ModuleTitle = module?.Title,
            LessonId = script.LessonId,
            LessonTitle = script.Lesson?.Title,
            BackgroundMusicId = script.BackgroundMusicId,
            BackgroundMusicTitle = script.BackgroundMusic?.Title,
            BackgroundMusicUrl = script.BackgroundMusic?.AudioUrl,
            Title = script.Title,
            OriginalContent = script.OriginalContent,
            PassingScore = script.PassingScore,
            DueAt = script.DueAt,
            IsRemedial = script.IsRemedial,
            CreatedBy = script.CreatedBy,
            CreatedByName = script.CreatedByUser?.FullName,
            Status = script.Status.ToString(),
            ScriptType = script.ScriptType,
            SubmissionFormat = SpeakingSubmissionFormats.Normalize(script.SubmissionFormat),
            PromptContent = script.PromptContent,
            StructureHints = script.StructureHints,
            TargetDurationSeconds = script.TargetDurationSeconds,
            SampleAudioUrl = script.SampleAudioUrl,
            InstructorNote = script.InstructorNote,
            UpdatedAt = script.UpdatedAt,
            Levels = script.Levels.Select(l => new SpeakingScriptLevelDto
            {
                LevelId = l.LevelId,
                ScriptId = l.ScriptId,
                Level = l.Level.ToString(),
                Content = l.Content,
                CleanScriptForScoring = l.CleanScriptForScoring,
                UpdatedAt = l.UpdatedAt
            }).OrderBy(l => l.Level).ToList(),
            RubricCriteria = (script.RubricCriteria != null && script.RubricCriteria.Count > 0)
                ? script.RubricCriteria.Select(r => new SpeakingRubricCriterionDto
                {
                    CriterionId = r.CriterionId,
                    ScriptId = r.ScriptId,
                    Code = r.Code,
                    Name = r.Name,
                    WeightPercentage = r.WeightPercentage,
                    IsMandatory = r.IsMandatory,
                    OrderIndex = r.OrderIndex,
                    UpdatedAt = r.UpdatedAt
                }).OrderBy(r => r.OrderIndex).ThenBy(r => r.Code).ToList()
                : ManageGradingRubricService.DefaultSaveCriteria.Select((d, idx) => new SpeakingRubricCriterionDto
                {
                    CriterionId = idx + 1,
                    ScriptId = script.ScriptId,
                    Code = d.Code,
                    Name = d.Name,
                    WeightPercentage = d.WeightPercentage,
                    IsMandatory = d.IsMandatory,
                    OrderIndex = d.OrderIndex,
                    UpdatedAt = script.UpdatedAt
                }).ToList()
        };
    }

    public static SpeakingSubmissionResponseDto MapSubmissionToResponseDto(
        SpeakingSubmission submission,
        int attemptNumber = 1,
        int totalAttempts = 1)
    {
        var script = submission.SpeakingScript ?? submission.Lesson?.SpeakingScript;
        var lesson = submission.Lesson;
        var course = script?.Course ?? lesson?.Course;
        var module = script?.Module ?? lesson?.Module;
        var learner = submission.Learner;
        var instructor = course?.Instructor;
        var gradedBy = submission.GradedBy;

        var title = !string.IsNullOrWhiteSpace(script?.Title)
            ? script.Title
            : (!string.IsNullOrWhiteSpace(lesson?.Title) ? lesson.Title : "Bài tập nói");

        var scope = script?.Scope.ToString() ?? "FINAL";

        var criteria = (script?.RubricCriteria != null && script.RubricCriteria.Count > 0)
            ? script.RubricCriteria.Select(r => new SpeakingRubricCriterionDto
            {
                CriterionId = r.CriterionId,
                ScriptId = r.ScriptId,
                Code = r.Code,
                Name = r.Name,
                WeightPercentage = r.WeightPercentage,
                IsMandatory = r.IsMandatory,
                OrderIndex = r.OrderIndex,
                UpdatedAt = r.UpdatedAt
            }).OrderBy(r => r.OrderIndex).ThenBy(r => r.Code).ToList()
            : ManageGradingRubricService.DefaultResponseCriteria.ToList();

        var (selectedLevel, cleanNote) = ExtractLevelAndNote(submission.Note);
        var (cleanFeedback, criterionScores) = ManageGradingRubricService.ParseFeedbackAndRubric(submission.Feedback);

        if (criterionScores.Count == 0 && submission.Score.HasValue && criteria.Count > 0)
        {
            criterionScores = criteria.Select(c => new SubmissionCriterionScoreDto
            {
                Code = c.Code,
                Name = c.Name,
                WeightPercentage = c.WeightPercentage,
                Score = submission.Score.Value,
                Feedback = null
            }).ToList();
        }

        var passingScore = script?.PassingScore ?? 80m;

        return new SpeakingSubmissionResponseDto
        {
            SubmissionId = submission.SubmissionId,
            ScriptId = submission.ScriptId ?? script?.ScriptId,
            ScriptTitle = title,
            Scope = scope,
            LessonId = submission.LessonId,
            LessonTitle = title,
            CourseId = course?.CourseId ?? 0,
            CourseTitle = course?.Title ?? string.Empty,
            CourseSlug = course?.Slug,
            ModuleId = module?.ModuleId,
            ModuleTitle = module?.Title,
            LearnerId = submission.LearnerId,
            LearnerName = learner?.FullName ?? string.Empty,
            LearnerEmail = learner?.Email ?? string.Empty,
            InstructorId = instructor?.UserId ?? 0,
            InstructorName = instructor?.FullName ?? string.Empty,
            AudioUrl = submission.AudioUrl,
            Note = cleanNote,
            StudentNote = submission.StudentNote ?? cleanNote,
            SelectedLevel = selectedLevel,
            AttemptNumber = attemptNumber,
            TotalAttempts = totalAttempts,
            PassingScore = passingScore,
            Status = (ManageGradingRubricService.HasZeroCriterion(criterionScores) && submission.Score.HasValue)
                ? SpeakingSubmissionStatus.NEEDS_RESUBMISSION.ToString()
                : submission.Status.ToString(),
            Score = submission.Score,
            Feedback = cleanFeedback,
            GradedById = submission.GradedById,
            GradedByName = gradedBy?.FullName,
            GradedAt = submission.GradedAt,
            SubmittedAt = submission.SubmittedAt,
            UpdatedAt = submission.UpdatedAt,
            RubricCriteria = criteria,
            CriterionScores = criterionScores
        };
    }

    public static SpeakingSubmissionHistoryDto MapSubmissionToHistoryDto(SpeakingSubmission s, int attemptNumber)
    {
        var (level, cleanNote) = ExtractLevelAndNote(s.Note);
        var hasZeroCriterion = ManageGradingRubricService.HasZeroCriterionInFeedback(s.Feedback);

        bool? isPassed = s.Score.HasValue
            ? (s.Status != SpeakingSubmissionStatus.NEEDS_RESUBMISSION && s.Score.Value >= 80 && !hasZeroCriterion)
            : null;

        string? gradeTier = null;
        if (s.Score.HasValue)
        {
            gradeTier = (isPassed == false && hasZeroCriterion)
                ? "Chưa đạt (Điểm liệt tiêu chí)"
                : SpeakingSubmissionResponseDto.GetGradeTier(s.Score.Value);
        }

        return new SpeakingSubmissionHistoryDto
        {
            SubmissionId = s.SubmissionId,
            ScriptId = s.ScriptId,
            LessonId = s.LessonId,
            AttemptNumber = attemptNumber,
            Score = s.Score,
            Status = isPassed == false ? SpeakingSubmissionStatus.NEEDS_RESUBMISSION.ToString() : s.Status.ToString(),
            IsPassed = isPassed,
            GradeTier = gradeTier,
            SubmittedAt = s.SubmittedAt,
            GradedAt = s.GradedAt,
            AudioUrl = s.AudioUrl,
            StudentNote = s.StudentNote ?? cleanNote,
            SelectedLevel = level
        };
    }

    private static (string? SelectedLevel, string? CleanNote) ExtractLevelAndNote(string? rawNote)
    {
        if (string.IsNullOrWhiteSpace(rawNote)) return (null, null);

        var match = Regex.Match(rawNote, @"\[LEVEL:([A-Za-z]+)\]");
        if (!match.Success)
        {
            var trimmed = rawNote.Trim();
            return (null, string.IsNullOrEmpty(trimmed) ? null : trimmed);
        }

        var level = match.Groups[1].Value.ToUpperInvariant();
        var clean = rawNote.Replace(match.Value, "").Trim();
        return (level, string.IsNullOrEmpty(clean) ? null : clean);
    }
}
