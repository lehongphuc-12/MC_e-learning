using System.Text.Json;
using System.Text.RegularExpressions;
using MC_BE.Core.Entities;
using MC_BE.Core.Enums;
using MC_BE.Features.Learning.DTOs;

namespace MC_BE.Features.Learning.Services.Speaking.Rubrics;

/// <summary>
/// Quản lý tiêu chí chấm điểm Rubric, trọng số (100%), tiêu chí điểm liệt và tính điểm đạt/chưa đạt.
/// </summary>
public class ManageGradingRubricService
{
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    public static readonly IReadOnlyList<SaveRubricCriterionDto> DefaultSaveCriteria = new List<SaveRubricCriterionDto>
    {
        new() { Code = "C01", Name = "Phát âm & thanh điệu", WeightPercentage = 18m, IsMandatory = true, OrderIndex = 1 },
        new() { Code = "C02", Name = "Độ rõ lời", WeightPercentage = 10m, IsMandatory = true, OrderIndex = 2 },
        new() { Code = "C03", Name = "Độ chính xác nội dung", WeightPercentage = 7m, IsMandatory = true, OrderIndex = 3 },
    };

    public static readonly IReadOnlyList<SpeakingRubricCriterionDto> DefaultResponseCriteria = new List<SpeakingRubricCriterionDto>
    {
        new() { CriterionId = 1, Code = "C01", Name = "Phát âm & thanh điệu", WeightPercentage = 18m, IsMandatory = true, OrderIndex = 1 },
        new() { CriterionId = 2, Code = "C02", Name = "Độ rõ lời", WeightPercentage = 10m, IsMandatory = true, OrderIndex = 2 },
        new() { CriterionId = 3, Code = "C03", Name = "Độ chính xác nội dung", WeightPercentage = 7m, IsMandatory = true, OrderIndex = 3 },
    };

    public void SyncRubricCriteria(SpeakingScript script, List<SaveRubricCriterionDto>? criteriaDtos)
    {
        var criteriaToSave = (criteriaDtos != null && criteriaDtos.Count > 0)
            ? criteriaDtos
            : DefaultSaveCriteria.ToList();

        var totalWeight = criteriaToSave.Sum(c => c.WeightPercentage);
        if (totalWeight > 100m)
        {
            throw new InvalidOperationException(
                $"Tổng trọng số các tiêu chí chấm điểm ({totalWeight}%) vượt quá 100%. Hệ thống không cho phép lưu thay đổi hoặc tạo bài nói khi vượt quá 100%.");
        }

        if (criteriaDtos != null && criteriaDtos.Count > 0 && Math.Round(totalWeight) < 100m)
        {
            throw new InvalidOperationException(
                $"Tổng trọng số các tiêu chí chấm điểm hiện tại là {totalWeight}%, chưa đủ 100%. Bắt buộc tổng trọng số phải đạt đủ 100% mới có thể tạo bài nói.");
        }

        script.RubricCriteria.Clear();

        int order = 1;
        foreach (var c in criteriaToSave)
        {
            if (string.IsNullOrWhiteSpace(c.Name)) continue;

            var code = string.IsNullOrWhiteSpace(c.Code) ? $"C{order:D2}" : c.Code.Trim();
            var isMandatory = c.IsMandatory || code is "C01" or "C02" or "C03";
            var weight = Math.Clamp(c.WeightPercentage, 0m, 100m);

            script.RubricCriteria.Add(new SpeakingRubricCriterion
            {
                ScriptId = script.ScriptId,
                Code = code,
                Name = c.Name.Trim(),
                WeightPercentage = weight,
                IsMandatory = isMandatory,
                OrderIndex = c.OrderIndex > 0 ? c.OrderIndex : order,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            });
            order++;
        }
    }

    public static bool HasZeroCriterion(IReadOnlyCollection<SubmissionCriterionScoreDto>? criterionScores)
        => criterionScores != null && criterionScores.Count > 0 && criterionScores.Any(c => c.Score <= 0);

    public static bool HasZeroCriterion(IReadOnlyCollection<CriterionScoreDto>? criterionScores)
        => criterionScores != null && criterionScores.Count > 0 && criterionScores.Any(c => c.Score <= 0);

    public static bool IsPassedScore(decimal score, IReadOnlyCollection<CriterionScoreDto>? criterionScores, decimal passingScore = 80m)
        => score >= passingScore && !HasZeroCriterion(criterionScores);

    public static string BuildFeedbackWithRubric(string? feedback, List<CriterionScoreDto>? criterionScores)
    {
        var cleanFeedback = feedback?.Trim() ?? string.Empty;
        if (criterionScores == null || criterionScores.Count == 0) return cleanFeedback;

        var rubricJson = JsonSerializer.Serialize(criterionScores);
        return $"{cleanFeedback}\n<!--RUBRIC_SCORES:{rubricJson}-->";
    }

    public static (string? CleanFeedback, List<SubmissionCriterionScoreDto> CriterionScores) ParseFeedbackAndRubric(string? rawFeedback)
    {
        if (string.IsNullOrWhiteSpace(rawFeedback))
        {
            return (null, new List<SubmissionCriterionScoreDto>());
        }

        var match = Regex.Match(rawFeedback, @"<!--RUBRIC_SCORES:(.*?)-->", RegexOptions.Singleline);
        if (!match.Success)
        {
            var trimmed = rawFeedback.Trim();
            return (string.IsNullOrEmpty(trimmed) ? null : trimmed, new List<SubmissionCriterionScoreDto>());
        }

        var parsedScores = new List<SubmissionCriterionScoreDto>();
        try
        {
            var parsed = JsonSerializer.Deserialize<List<SubmissionCriterionScoreDto>>(match.Groups[1].Value, JsonOptions);
            if (parsed != null && parsed.Count > 0) parsedScores = parsed;
        }
        catch
        {
            // Ignore malformed embedded rubric JSON
        }

        var cleanFeedback = rawFeedback.Replace(match.Value, "").Trim();
        return (string.IsNullOrEmpty(cleanFeedback) ? null : cleanFeedback, parsedScores);
    }

    public static bool HasZeroCriterionInFeedback(string? feedback)
    {
        var (_, scores) = ParseFeedbackAndRubric(feedback);
        return HasZeroCriterion(scores);
    }

    public static bool IsSubmissionActuallyPassed(SpeakingSubmission s, decimal passingScore)
    {
        if (s.Status != SpeakingSubmissionStatus.GRADED) return false;
        if (!s.Score.HasValue || s.Score.Value < passingScore) return false;
        return !HasZeroCriterionInFeedback(s.Feedback);
    }
}
