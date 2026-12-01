using MC_BE.Core.Entities;
using MC_BE.Core.Enums;
using MC_BE.Features.Learning.DTOs;
using MC_BE.Features.Learning.Hubs;
using MC_BE.Features.Learning.Repositories.Interfaces;
using MC_BE.Features.Learning.Services.Speaking.Rubrics;
using MC_BE.Shared.Data;
using MC_BE.Shared.Repositories.Interfaces;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace MC_BE.Features.Learning.Services.Speaking.Scripts;

/// <summary>
/// Cập nhật và xóa bài tập nói, nội dung từng level cho Giảng viên.
/// </summary>
public class UpdateSpeakingScriptService
{
    private readonly ISpeakingScriptRepository _scriptRepository;
    private readonly SpeakingScriptParserService _parserService;
    private readonly ManageGradingRubricService _rubricService;
    private readonly CreateSpeakingScriptService _createService;
    private readonly IUnitOfWork _unitOfWork;
    private readonly SmartMcDbContext _context;
    private readonly ILogger<UpdateSpeakingScriptService> _logger;
    private readonly IHubContext<LearningHub> _learningHubContext;

    public UpdateSpeakingScriptService(
        ISpeakingScriptRepository scriptRepository,
        SpeakingScriptParserService parserService,
        ManageGradingRubricService rubricService,
        CreateSpeakingScriptService createService,
        IUnitOfWork unitOfWork,
        SmartMcDbContext context,
        ILogger<UpdateSpeakingScriptService> logger,
        IHubContext<LearningHub> learningHubContext)
    {
        _scriptRepository = scriptRepository;
        _parserService = parserService;
        _rubricService = rubricService;
        _createService = createService;
        _unitOfWork = unitOfWork;
        _context = context;
        _logger = logger;
        _learningHubContext = learningHubContext;
    }

    public async Task<SpeakingScriptDto> SaveAndPublishAsync(int lessonId, SaveScriptRequest request, int instructorId)
    {
        var lesson = await SpeakingScriptSharedHelper.VerifyLessonOwnershipAsync(_context, lessonId, instructorId);
        SpeakingScriptSharedHelper.ValidateScriptContent(request.ScriptType, request.PromptContent, request.Levels?.Count ?? 0);

        var existingScript = await _scriptRepository.GetByLessonIdAsync(lessonId);
        if (existingScript == null)
        {
            return await _createService.CreateNewForLessonAsync(lesson, request, instructorId);
        }

        existingScript.CourseId = lesson.CourseId;
        existingScript.ModuleId = lesson.ModuleId;
        existingScript.Scope = request.Scope;
        existingScript.Title = request.Title.Trim();
        existingScript.ScriptType = request.ScriptType;
        existingScript.SubmissionFormat = SpeakingSubmissionFormats.Normalize(request.SubmissionFormat);
        if (request.PassingScore > 0) existingScript.PassingScore = request.PassingScore;
        existingScript.Status = SpeakingScriptStatus.PUBLISHED;
        existingScript.UpdatedAt = DateTime.UtcNow;
        existingScript.DueAt = request.DueAt;
        if (request.IsRemedial.HasValue) existingScript.IsRemedial = request.IsRemedial.Value;
        if (request.SampleAudioUrl != null)
        {
            existingScript.SampleAudioUrl = string.IsNullOrWhiteSpace(request.SampleAudioUrl) ? null : request.SampleAudioUrl.Trim();
        }
        if (request.InstructorNote != null)
        {
            existingScript.InstructorNote = string.IsNullOrWhiteSpace(request.InstructorNote) ? null : request.InstructorNote.Trim();
        }

        if (request.ScriptType == SpeakingScriptType.OpenPrompt)
        {
            SpeakingScriptSharedHelper.ClearLevelsForOpenPrompt(
                _context, existingScript, request.PromptContent, request.StructureHints, request.TargetDurationSeconds);
        }
        else
        {
            existingScript.PromptContent = null;
            existingScript.StructureHints = null;
            existingScript.TargetDurationSeconds = null;
            if (!string.IsNullOrWhiteSpace(request.OriginalContent)) existingScript.OriginalContent = request.OriginalContent;
            if (request.Levels != null)
            {
                SpeakingScriptSharedHelper.UpsertScriptLevels(
                    existingScript, request.Levels, existingScript.OriginalContent, isNewScript: false, _parserService);
            }
        }

        if (request.RubricCriteria != null) _rubricService.SyncRubricCriteria(existingScript, request.RubricCriteria);

        _scriptRepository.Update(existingScript);
        await _unitOfWork.SaveChangesAsync();

        var refreshed = await _scriptRepository.GetByLessonIdAsync(lessonId);
        var resultDto = SpeakingDtoMapper.MapScriptToDto(refreshed!);
        await SpeakingScriptSharedHelper.NotifyUpdatedAsync(
            _learningHubContext, _logger, resultDto.CourseId, resultDto.ModuleId, resultDto.LessonId, resultDto.ScriptId, "PUBLISHED");
        return resultDto;
    }

    public async Task<SpeakingScriptDto?> UpdateLevelContentAsync(int scriptId, SpeakingLevel level, UpdateLevelContentRequest request, int instructorId)
    {
        var script = await _scriptRepository.GetByIdWithDetailsAsync(scriptId);
        if (script == null) return null;

        var courseId = script.CourseId != 0 ? script.CourseId : (script.Lesson?.CourseId ?? 0);
        await SpeakingScriptSharedHelper.VerifyCourseOwnershipAsync(_context, courseId, instructorId);

        var scriptLevel = script.Levels.FirstOrDefault(l => l.Level == level);
        var cleanScoring = !string.IsNullOrWhiteSpace(request.CleanScriptForScoring)
            ? request.CleanScriptForScoring
            : _parserService.ExtractCleanScript(request.Content);

        if (scriptLevel != null)
        {
            scriptLevel.Content = request.Content.Trim();
            scriptLevel.CleanScriptForScoring = cleanScoring;
            scriptLevel.UpdatedAt = DateTime.UtcNow;
        }
        else
        {
            script.Levels.Add(new SpeakingScriptLevel
            {
                ScriptId = scriptId,
                Level = level,
                Content = request.Content.Trim(),
                CleanScriptForScoring = cleanScoring,
                UpdatedAt = DateTime.UtcNow
            });
        }

        script.UpdatedAt = DateTime.UtcNow;
        _scriptRepository.Update(script);
        await _unitOfWork.SaveChangesAsync();

        var refreshed = await _scriptRepository.GetByIdWithDetailsAsync(scriptId);
        var resultDto = SpeakingDtoMapper.MapScriptToDto(refreshed!);
        await SpeakingScriptSharedHelper.NotifyUpdatedAsync(
            _learningHubContext, _logger, resultDto.CourseId, resultDto.ModuleId, resultDto.LessonId, resultDto.ScriptId, "LEVEL_UPDATED");
        return resultDto;
    }

    public async Task<SpeakingScriptDto> UpdateScriptAsync(int scriptId, UpdateSpeakingScriptRequest request, int instructorId)
    {
        var script = await _scriptRepository.GetByIdWithDetailsAsync(scriptId)
            ?? throw new KeyNotFoundException($"Không tìm thấy kịch bản với ID {scriptId}.");

        var courseId = script.CourseId != 0 ? script.CourseId : (script.Lesson?.CourseId ?? 0);
        await SpeakingScriptSharedHelper.VerifyCourseOwnershipAsync(_context, courseId, instructorId);

        var effectiveScope = request.Scope ?? script.Scope;
        var effectiveLessonId = effectiveScope == SpeakingScope.LESSON ? request.LessonId ?? script.LessonId : null;
        var effectiveIsRemedial = request.IsRemedial ?? script.IsRemedial;
        if (!effectiveIsRemedial && effectiveScope == SpeakingScope.LESSON && effectiveLessonId.HasValue &&
            await _context.SpeakingScripts.AnyAsync(x => x.ScriptId != scriptId && x.LessonId == effectiveLessonId && !x.IsRemedial))
        {
            throw new ArgumentException("Bài học này đã có Speaking chính thức. Có thể tạo thêm Speaking bổ trợ riêng.");
        }

        if (request.CourseId.HasValue && request.CourseId.Value > 0)
        {
            await SpeakingScriptSharedHelper.VerifyCourseOwnershipAsync(_context, request.CourseId.Value, instructorId);
            script.CourseId = request.CourseId.Value;
        }

        ApplyScopeAndMetadata(script, request);

        var targetScriptType = request.ScriptType ?? script.ScriptType;
        script.ScriptType = targetScriptType;
        if (!string.IsNullOrWhiteSpace(request.SubmissionFormat))
        {
            if (!SpeakingSubmissionFormats.IsValid(request.SubmissionFormat))
            {
                throw new ArgumentException("Hình thức nộp bài không hợp lệ. Chỉ chấp nhận Audio, Video hoặc Both.");
            }
            script.SubmissionFormat = SpeakingSubmissionFormats.Normalize(request.SubmissionFormat);
        }

        if (targetScriptType == SpeakingScriptType.OpenPrompt)
        {
            var effectivePrompt = request.PromptContent ?? script.PromptContent;
            if (string.IsNullOrWhiteSpace(effectivePrompt))
            {
                throw new ArgumentException("Nội dung tình huống / đề bài mở không được để trống khi chọn loại đề mở.");
            }
            var hints = request.StructureHints != null ? request.StructureHints : script.StructureHints;
            var duration = request.TargetDurationSeconds.HasValue
                ? (request.TargetDurationSeconds.Value <= 0 ? (int?)null : request.TargetDurationSeconds.Value)
                : script.TargetDurationSeconds;
            SpeakingScriptSharedHelper.ClearLevelsForOpenPrompt(_context, script, effectivePrompt, hints, duration);
        }
        else
        {
            script.PromptContent = null;
            script.StructureHints = null;
            script.TargetDurationSeconds = null;
            if (request.OriginalContent != null) script.OriginalContent = request.OriginalContent;

            if (request.Levels != null && request.Levels.Count > 0)
            {
                SpeakingScriptSharedHelper.UpsertScriptLevels(
                    script, request.Levels, script.OriginalContent, isNewScript: false, _parserService);
            }
            else if (script.Levels.Count < 3)
            {
                throw new ArgumentException("Phải cung cấp đủ 3 cấp độ (BEGINNER, INTERMEDIATE, ADVANCED) khi chuyển sang bài nói có kịch bản.");
            }
        }

        if (request.RubricCriteria != null) _rubricService.SyncRubricCriteria(script, request.RubricCriteria);

        _scriptRepository.Update(script);
        await _unitOfWork.SaveChangesAsync();

        var refreshed = await _scriptRepository.GetByIdWithDetailsAsync(scriptId);
        var resultDto = SpeakingDtoMapper.MapScriptToDto(refreshed!);
        await SpeakingScriptSharedHelper.NotifyUpdatedAsync(
            _learningHubContext, _logger, resultDto.CourseId, resultDto.ModuleId, resultDto.LessonId, resultDto.ScriptId, "UPDATED");
        return resultDto;
    }

    public async Task<bool> DeleteScriptAsync(int lessonId, int instructorId)
    {
        await SpeakingScriptSharedHelper.VerifyLessonOwnershipAsync(_context, lessonId, instructorId);
        var script = await _scriptRepository.GetByLessonIdAsync(lessonId);
        if (script == null) return false;

        var courseId = script.CourseId != 0 ? script.CourseId : (script.Lesson?.CourseId ?? 0);
        var moduleId = script.ModuleId;
        var sId = script.ScriptId;

        _scriptRepository.Remove(script);
        await _unitOfWork.SaveChangesAsync();

        await SpeakingScriptSharedHelper.NotifyUpdatedAsync(_learningHubContext, _logger, courseId, moduleId, lessonId, sId, "DELETED");
        return true;
    }

    public async Task<bool> DeleteScriptByIdAsync(int scriptId, int instructorId)
    {
        var script = await _scriptRepository.GetByIdWithDetailsAsync(scriptId);
        if (script == null) return false;

        var courseId = script.CourseId != 0 ? script.CourseId : (script.Lesson?.CourseId ?? 0);
        await SpeakingScriptSharedHelper.VerifyCourseOwnershipAsync(_context, courseId, instructorId);

        var moduleId = script.ModuleId;
        var lId = script.LessonId;

        _scriptRepository.Remove(script);
        await _unitOfWork.SaveChangesAsync();

        await SpeakingScriptSharedHelper.NotifyUpdatedAsync(_learningHubContext, _logger, courseId, moduleId, lId, scriptId, "DELETED");
        return true;
    }

    private static void ApplyScopeAndMetadata(SpeakingScript script, UpdateSpeakingScriptRequest request)
    {
        var targetModuleId = request.ModuleId ?? request.ChapterId;

        if (request.Scope.HasValue)
        {
            script.Scope = request.Scope.Value;
            if (script.Scope == SpeakingScope.FINAL)
            {
                script.ModuleId = null;
                script.LessonId = null;
            }
            else if (script.Scope == SpeakingScope.CHAPTER)
            {
                script.ModuleId = targetModuleId ?? script.ModuleId;
                script.LessonId = null;
            }
            else if (script.Scope == SpeakingScope.LESSON)
            {
                script.ModuleId = targetModuleId ?? script.ModuleId;
                script.LessonId = request.LessonId ?? script.LessonId;
            }
        }
        else
        {
            if (targetModuleId.HasValue) script.ModuleId = targetModuleId.Value;
            if (request.LessonId.HasValue) script.LessonId = request.LessonId.Value;
        }

        if (request.BackgroundMusicId.HasValue)
        {
            script.BackgroundMusicId = request.BackgroundMusicId.Value <= 0 ? null : request.BackgroundMusicId.Value;
        }
        if (!string.IsNullOrWhiteSpace(request.Title)) script.Title = request.Title.Trim();
        if (request.PassingScore.HasValue && request.PassingScore.Value > 0) script.PassingScore = request.PassingScore.Value;
        script.UpdatedAt = DateTime.UtcNow;
        if (request.DueAt.HasValue) script.DueAt = request.DueAt.Value;
        if (request.IsRemedial.HasValue) script.IsRemedial = request.IsRemedial.Value;

        if (request.ClearSampleAudio == true) script.SampleAudioUrl = null;
        else if (request.SampleAudioUrl != null)
        {
            script.SampleAudioUrl = string.IsNullOrWhiteSpace(request.SampleAudioUrl) ? null : request.SampleAudioUrl.Trim();
        }

        if (request.InstructorNote != null)
        {
            script.InstructorNote = string.IsNullOrWhiteSpace(request.InstructorNote) ? null : request.InstructorNote.Trim();
        }
    }
}
