using MC_BE.Core.Enums;
using MC_BE.Features.Learning.DTOs;
using MC_BE.Features.Learning.Repositories.Interfaces;

namespace MC_BE.Features.Learning.Services.Speaking.Scripts;

/// <summary>
/// Lấy đề bài tập nói, kịch bản 3 level và danh sách bài tập nói cho Học viên & Giảng viên.
/// </summary>
public class GetSpeakingScriptService
{
    private readonly ISpeakingScriptRepository _scriptRepository;

    public GetSpeakingScriptService(ISpeakingScriptRepository scriptRepository)
    {
        _scriptRepository = scriptRepository;
    }

    public async Task<SpeakingScriptDto?> GetScriptByLessonAsync(int lessonId)
    {
        var script = await _scriptRepository.GetByLessonIdAsync(lessonId);
        return script == null ? null : SpeakingDtoMapper.MapScriptToDto(script);
    }

    public async Task<SpeakingScriptLevelDto?> GetLevelContentAsync(int lessonId, SpeakingLevel level)
    {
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
        string? search)
    {
        var scripts = await _scriptRepository.GetAllWithDetailsAsync(courseId, scope, moduleId, lessonId, search);
        return scripts.Select(SpeakingDtoMapper.MapScriptToDto);
    }

    public async Task<SpeakingScriptDto?> GetScriptByIdAsync(int scriptId)
    {
        var script = await _scriptRepository.GetByIdWithDetailsAsync(scriptId);
        return script == null ? null : SpeakingDtoMapper.MapScriptToDto(script);
    }

    public async Task<IEnumerable<SpeakingScriptDto>> GetScriptsByCourseAsync(int courseId)
    {
        var scripts = await _scriptRepository.GetByCourseIdAsync(courseId);
        return scripts.Select(SpeakingDtoMapper.MapScriptToDto);
    }
}
