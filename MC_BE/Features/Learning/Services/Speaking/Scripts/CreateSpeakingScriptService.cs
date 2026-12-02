using MC_BE.Core.Entities;
using MC_BE.Core.Enums;
using MC_BE.Features.Learning.DTOs;
using MC_BE.Features.Learning.Hubs;
using MC_BE.Features.Learning.Repositories.Interfaces;
using MC_BE.Features.Learning.Services.Speaking.Rubrics;
using MC_BE.Shared.Data;
using MC_BE.Shared.Repositories.Interfaces;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace MC_BE.Features.Learning.Services.Speaking.Scripts;

/// <summary>
/// Tạo bài tập nói, parse file kịch bản 3 level và xuất bản kịch bản mới.
/// </summary>
public class CreateSpeakingScriptService
{
    private readonly ISpeakingScriptRepository _scriptRepository;
    private readonly SpeakingScriptParserService _parserService;
    private readonly ManageGradingRubricService _rubricService;
    private readonly IUnitOfWork _unitOfWork;
    private readonly SmartMcDbContext _context;
    private readonly ILogger<CreateSpeakingScriptService> _logger;
    private readonly IHubContext<LearningHub> _learningHubContext;

    public CreateSpeakingScriptService(
        ISpeakingScriptRepository scriptRepository,
        SpeakingScriptParserService parserService,
        ManageGradingRubricService rubricService,
        IUnitOfWork unitOfWork,
        SmartMcDbContext context,
        ILogger<CreateSpeakingScriptService> logger,
        IHubContext<LearningHub> learningHubContext)
    {
        _scriptRepository = scriptRepository;
        _parserService = parserService;
        _rubricService = rubricService;
        _unitOfWork = unitOfWork;
        _context = context;
        _logger = logger;
        _learningHubContext = learningHubContext;
    }

    public async Task<ParsePreviewDto> ParseFileDirectAsync(IFormFile file)
    {
        var parseResult = await _parserService.ParseFileAsync(file);

        return new ParsePreviewDto
        {
            Success = parseResult.Success,
            Errors = parseResult.Errors,
            OriginalContent = parseResult.OriginalContent,
            Levels = parseResult.Levels.Values.Select(l => new LevelPreviewDto
            {
                Level = l.Level,
                Content = l.Content,
                CleanScriptForScoring = l.CleanScriptForScoring
            }).OrderBy(l => l.Level).ToList()
        };
    }

    public async Task<ParsePreviewDto> ParseScriptFileAsync(int lessonId, IFormFile file, int instructorId)
    {
        await SpeakingScriptSharedHelper.VerifyLessonOwnershipAsync(_context, lessonId, instructorId);
        return await ParseFileDirectAsync(file);
    }

    public async Task<SpeakingScriptDto> CreateScriptAsync(CreateSpeakingScriptRequest request, int instructorId)
    {
        await SpeakingScriptSharedHelper.VerifyCourseOwnershipAsync(_context, request.CourseId, instructorId);

        var targetModuleId = request.Scope is SpeakingScope.CHAPTER or SpeakingScope.LESSON
            ? (request.ModuleId ?? request.ChapterId)
            : null;

        if (targetModuleId.HasValue)
        {
            var moduleBelongsToCourse = await _context.Modules
                .AnyAsync(m => m.ModuleId == targetModuleId.Value && m.CourseId == request.CourseId);
            if (!moduleBelongsToCourse)
            {
                throw new ArgumentException("Chương học không thuộc khóa học đã chọn.");
            }
        }

        if (request.Scope == SpeakingScope.LESSON && request.LessonId.HasValue)
        {
            var lessonBelongsToCourse = await _context.Lessons
                .AnyAsync(l => l.LessonId == request.LessonId.Value && l.CourseId == request.CourseId);
            if (!lessonBelongsToCourse)
            {
                throw new ArgumentException("Bài học không thuộc khóa học đã chọn.");
            }
        }

        if (!request.IsRemedial && request.Scope == SpeakingScope.LESSON && request.LessonId.HasValue &&
            await _context.SpeakingScripts.AnyAsync(x => x.LessonId == request.LessonId && !x.IsRemedial))
        {
            throw new ArgumentException("Bài học này đã có Speaking chính thức. Có thể tạo thêm Speaking bổ trợ riêng.");
        }

        SpeakingScriptSharedHelper.ValidateScriptContent(request.ScriptType, request.PromptContent, request.Levels?.Count ?? 0);

        var script = new SpeakingScript
        {
            CourseId = request.CourseId,
            Scope = request.Scope,
            ModuleId = targetModuleId,
            LessonId = request.Scope == SpeakingScope.LESSON ? request.LessonId : null,
            BackgroundMusicId = request.BackgroundMusicId > 0 ? request.BackgroundMusicId : null,
            Title = request.Title.Trim(),
            ScriptType = request.ScriptType,
            SubmissionFormat = SpeakingSubmissionFormats.Normalize(request.SubmissionFormat),
            PromptContent = request.ScriptType == SpeakingScriptType.OpenPrompt ? request.PromptContent?.Trim() : null,
            StructureHints = request.ScriptType == SpeakingScriptType.OpenPrompt && !string.IsNullOrWhiteSpace(request.StructureHints) ? request.StructureHints.Trim() : null,
            TargetDurationSeconds = request.ScriptType == SpeakingScriptType.OpenPrompt && request.TargetDurationSeconds > 0 ? request.TargetDurationSeconds : null,
            OriginalContent = request.ScriptType == SpeakingScriptType.Scripted ? request.OriginalContent : null,
            PassingScore = request.PassingScore > 0 ? request.PassingScore : 80.00m,
            DueAt = request.DueAt,
            IsRemedial = request.IsRemedial,
            SampleAudioUrl = string.IsNullOrWhiteSpace(request.SampleAudioUrl) ? null : request.SampleAudioUrl.Trim(),
            InstructorNote = string.IsNullOrWhiteSpace(request.InstructorNote) ? null : request.InstructorNote.Trim(),
            CreatedBy = instructorId,
            Status = SpeakingScriptStatus.PUBLISHED,
            UpdatedAt = DateTime.UtcNow
        };

        if (request.ScriptType == SpeakingScriptType.Scripted && request.Levels != null)
        {
            SpeakingScriptSharedHelper.UpsertScriptLevels(script, request.Levels, request.OriginalContent, isNewScript: true, _parserService);
        }

        _rubricService.SyncRubricCriteria(script, request.RubricCriteria);

        await _scriptRepository.AddAsync(script);
        await _unitOfWork.SaveChangesAsync();

        var refreshed = await _scriptRepository.GetByIdWithDetailsAsync(script.ScriptId);
        var resultDto = SpeakingDtoMapper.MapScriptToDto(refreshed!);
        await SpeakingScriptSharedHelper.NotifyUpdatedAsync(
            _learningHubContext, _logger, resultDto.CourseId, resultDto.ModuleId, resultDto.LessonId, resultDto.ScriptId, "CREATED");
        return resultDto;
    }

    public async Task<SpeakingScriptDto> CreateNewForLessonAsync(Lesson lesson, SaveScriptRequest request, int instructorId)
    {
        var newScript = new SpeakingScript
        {
            CourseId = lesson.CourseId,
            ModuleId = lesson.ModuleId,
            LessonId = lesson.LessonId,
            Scope = request.Scope,
            Title = request.Title.Trim(),
            ScriptType = request.ScriptType,
            SubmissionFormat = SpeakingSubmissionFormats.Normalize(request.SubmissionFormat),
            PromptContent = request.ScriptType == SpeakingScriptType.OpenPrompt ? request.PromptContent?.Trim() : null,
            StructureHints = request.ScriptType == SpeakingScriptType.OpenPrompt && !string.IsNullOrWhiteSpace(request.StructureHints) ? request.StructureHints.Trim() : null,
            TargetDurationSeconds = request.ScriptType == SpeakingScriptType.OpenPrompt && request.TargetDurationSeconds > 0 ? request.TargetDurationSeconds : null,
            OriginalContent = request.ScriptType == SpeakingScriptType.Scripted ? request.OriginalContent : null,
            PassingScore = request.PassingScore,
            DueAt = request.DueAt,
            IsRemedial = request.IsRemedial ?? false,
            SampleAudioUrl = string.IsNullOrWhiteSpace(request.SampleAudioUrl) ? null : request.SampleAudioUrl.Trim(),
            InstructorNote = string.IsNullOrWhiteSpace(request.InstructorNote) ? null : request.InstructorNote.Trim(),
            CreatedBy = instructorId,
            Status = SpeakingScriptStatus.PUBLISHED,
            UpdatedAt = DateTime.UtcNow
        };

        if (request.ScriptType == SpeakingScriptType.Scripted && request.Levels != null)
        {
            SpeakingScriptSharedHelper.UpsertScriptLevels(newScript, request.Levels, request.OriginalContent, isNewScript: true, _parserService);
        }

        _rubricService.SyncRubricCriteria(newScript, request.RubricCriteria);
        await _scriptRepository.AddAsync(newScript);
        await _unitOfWork.SaveChangesAsync();

        var refreshed = await _scriptRepository.GetByLessonIdAsync(lesson.LessonId);
        var resultDto = SpeakingDtoMapper.MapScriptToDto(refreshed!);
        await SpeakingScriptSharedHelper.NotifyUpdatedAsync(
            _learningHubContext, _logger, resultDto.CourseId, resultDto.ModuleId, resultDto.LessonId, resultDto.ScriptId, "PUBLISHED");
        return resultDto;
    }
}
