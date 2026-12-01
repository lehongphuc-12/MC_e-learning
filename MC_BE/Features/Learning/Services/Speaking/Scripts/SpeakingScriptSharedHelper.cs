using MC_BE.Core.Entities;
using MC_BE.Core.Enums;
using MC_BE.Features.Learning.DTOs;
using MC_BE.Features.Learning.Hubs;
using MC_BE.Shared.Data;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace MC_BE.Features.Learning.Services.Speaking.Scripts;

internal static class SpeakingScriptSharedHelper
{
    public static void ValidateScriptContent(SpeakingScriptType scriptType, string? promptContent, int levelsCount)
    {
        if (scriptType == SpeakingScriptType.OpenPrompt)
        {
            if (string.IsNullOrWhiteSpace(promptContent))
            {
                throw new ArgumentException("Nội dung tình huống / đề bài mở không được để trống khi chọn loại đề mở.");
            }
        }
        else if (levelsCount < 3)
        {
            throw new ArgumentException("Phải cung cấp đủ 3 cấp độ (BEGINNER, INTERMEDIATE, ADVANCED) cho bài nói có kịch bản.");
        }
    }

    public static void UpsertScriptLevels(
        SpeakingScript script,
        List<SaveLevelDto> levels,
        string? originalContent,
        bool isNewScript,
        SpeakingScriptParserService parserService)
    {
        var validFallback = levels.FirstOrDefault(l => !string.IsNullOrWhiteSpace(l.Content))?.Content
            ?? originalContent
            ?? script.Levels.FirstOrDefault(l => !string.IsNullOrWhiteSpace(l.Content))?.Content
            ?? string.Empty;

        foreach (var lvlDto in levels)
        {
            var contentToSave = !string.IsNullOrWhiteSpace(lvlDto.Content)
                ? lvlDto.Content.Trim()
                : validFallback.Trim();

            var cleanScoring = !string.IsNullOrWhiteSpace(lvlDto.CleanScriptForScoring)
                ? lvlDto.CleanScriptForScoring
                : parserService.ExtractCleanScript(contentToSave);

            var existingLevel = isNewScript ? null : script.Levels.FirstOrDefault(l => l.Level == lvlDto.Level);
            if (existingLevel != null)
            {
                existingLevel.Content = contentToSave;
                existingLevel.CleanScriptForScoring = cleanScoring;
                existingLevel.UpdatedAt = DateTime.UtcNow;
            }
            else
            {
                script.Levels.Add(new SpeakingScriptLevel
                {
                    ScriptId = isNewScript ? 0 : script.ScriptId,
                    Level = lvlDto.Level,
                    Content = contentToSave,
                    CleanScriptForScoring = cleanScoring,
                    UpdatedAt = DateTime.UtcNow
                });
            }
        }
    }

    public static void ClearLevelsForOpenPrompt(
        SmartMcDbContext context,
        SpeakingScript script,
        string? promptContent,
        string? structureHints,
        int? targetDurationSeconds)
    {
        script.PromptContent = promptContent?.Trim();
        script.StructureHints = string.IsNullOrWhiteSpace(structureHints) ? null : structureHints.Trim();
        script.TargetDurationSeconds = targetDurationSeconds is > 0 ? targetDurationSeconds : null;

        if (script.Levels.Count > 0)
        {
            context.SpeakingScriptLevels.RemoveRange(script.Levels);
            script.Levels.Clear();
        }
        script.OriginalContent = null;
    }

    public static async Task<Lesson> VerifyLessonOwnershipAsync(SmartMcDbContext context, int lessonId, int instructorId)
    {
        var lesson = await context.Lessons
            .Include(l => l.Course)
            .FirstOrDefaultAsync(l => l.LessonId == lessonId)
            ?? throw new KeyNotFoundException($"Không tìm thấy bài học với ID {lessonId}.");

        if (lesson.Course.InstructorId != instructorId)
        {
            throw new UnauthorizedAccessException("Bạn không có quyền quản lý kịch bản cho khóa học này.");
        }

        return lesson;
    }

    public static async Task VerifyCourseOwnershipAsync(SmartMcDbContext context, int courseId, int instructorId)
    {
        var course = await context.Courses.FirstOrDefaultAsync(c => c.CourseId == courseId)
            ?? throw new KeyNotFoundException($"Không tìm thấy khóa học với ID {courseId}.");

        if (course.InstructorId != instructorId)
        {
            throw new UnauthorizedAccessException("Bạn không có quyền quản lý kịch bản cho khóa học này.");
        }
    }

    public static async Task NotifyUpdatedAsync(
        IHubContext<LearningHub> hubContext,
        ILogger logger,
        int courseId,
        int? moduleId,
        int? lessonId,
        int scriptId,
        string action)
    {
        try
        {
            var payload = new { courseId, moduleId, lessonId, scriptId, speakingScriptId = scriptId, action };
            await hubContext.Clients.All.SendAsync("SpeakingAssignmentUpdated", payload);
            if (courseId > 0)
            {
                await hubContext.Clients.Group($"Course_{courseId}").SendAsync("SpeakingAssignmentUpdated", payload);
            }
            logger.LogInformation("SignalR: Sent SpeakingAssignmentUpdated CourseId={CourseId}, ScriptId={ScriptId}, Action={Action}", courseId, scriptId, action);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Failed to send SpeakingAssignmentUpdated SignalR notification.");
        }
    }
}
