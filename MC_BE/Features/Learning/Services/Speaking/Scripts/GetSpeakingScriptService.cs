using MC_BE.Core.Enums;
using MC_BE.Features.Learning.DTOs;
using MC_BE.Features.Learning.Repositories.Interfaces;
using MC_BE.Shared.Data;

namespace MC_BE.Features.Learning.Services.Speaking.Scripts;

/// <summary>
/// Lấy đề bài tập nói, kịch bản 3 level và danh sách bài tập nói cho Học viên & Giảng viên.
/// </summary>
public class GetSpeakingScriptService
{
    private readonly ISpeakingScriptRepository _scriptRepository;
    private readonly SmartMcDbContext _context;

    public GetSpeakingScriptService(ISpeakingScriptRepository scriptRepository, SmartMcDbContext context)
    {
        _scriptRepository = scriptRepository;
        _context = context;
    }

    public async Task<SpeakingScriptDto?> GetScriptByLessonAsync(int lessonId, int? instructorId = null)
    {
        var script = await _scriptRepository.GetByLessonIdAsync(lessonId);
        if (script == null) return null;

        if (instructorId.HasValue)
        {
            var courseId = script.CourseId != 0 ? script.CourseId : (script.Lesson?.CourseId ?? 0);
            await SpeakingScriptSharedHelper.VerifyCourseOwnershipAsync(_context, courseId, instructorId.Value);
        }

        return SpeakingDtoMapper.MapScriptToDto(script);
    }

    public async Task<SpeakingScriptLevelDto?> GetLevelContentAsync(int lessonId, SpeakingLevel level, int? instructorId = null)
    {
        if (instructorId.HasValue)
        {
            await SpeakingScriptSharedHelper.VerifyLessonOwnershipAsync(_context, lessonId, instructorId.Value);
        }

        var scriptLevel = await _scriptRepository.GetLevelByLessonIdAsync(lessonId, level);
        if (scriptLevel == null) return null;

        return new SpeakingScriptLevelDto
        {
            LevelId = scriptLevel.LevelId,
            ScriptId = scriptLevel.ScriptId,
            Level = scriptLevel.Level.ToString(),
            Content = scriptLevel.Content,
            CleanScriptForScoring = scriptLevel.CleanScriptForScoring,
            UpdatedAt = scriptLevel.UpdatedAt
        };
    }

    public async Task<IEnumerable<SpeakingScriptDto>> GetAllScriptsAsync(
        int? courseId,
        SpeakingScope? scope,
        int? moduleId,
        int? lessonId,
        string? search,
        int? instructorId = null)
    {
        var scripts = await _scriptRepository.GetAllWithDetailsAsync(courseId, scope, moduleId, lessonId, search, instructorId);
        return scripts.Select(SpeakingDtoMapper.MapScriptToDto);
    }

    public async Task<SpeakingScriptDto?> GetScriptByIdAsync(int scriptId, int? instructorId = null)
    {
        var script = await _scriptRepository.GetByIdWithDetailsAsync(scriptId);
        if (script == null) return null;

        if (instructorId.HasValue)
        {
            var courseId = script.CourseId != 0 ? script.CourseId : (script.Lesson?.CourseId ?? 0);
            await SpeakingScriptSharedHelper.VerifyCourseOwnershipAsync(_context, courseId, instructorId.Value);
        }

        return SpeakingDtoMapper.MapScriptToDto(script);
    }

    public async Task<IEnumerable<SpeakingScriptDto>> GetScriptsByCourseAsync(int courseId, int? instructorId = null)
    {
        if (instructorId.HasValue)
        {
            await SpeakingScriptSharedHelper.VerifyCourseOwnershipAsync(_context, courseId, instructorId.Value);
        }

        var scripts = await _scriptRepository.GetByCourseIdAsync(courseId);
        return scripts.Select(SpeakingDtoMapper.MapScriptToDto);
    }
}
