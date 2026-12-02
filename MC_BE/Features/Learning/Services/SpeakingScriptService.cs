using MC_BE.Core.Enums;
using MC_BE.Features.Learning.DTOs;
using MC_BE.Features.Learning.Services.Interfaces;
using MC_BE.Features.Learning.Services.Speaking.Scripts;
using Microsoft.AspNetCore.Http;

namespace MC_BE.Features.Learning.Services;

/// <summary>
/// Facade điều phối ISpeakingScriptService sang Create / Update / GetSpeakingScriptService.
/// </summary>
public class SpeakingScriptService : ISpeakingScriptService
{
    private readonly CreateSpeakingScriptService _createService;
    private readonly UpdateSpeakingScriptService _updateService;
    private readonly GetSpeakingScriptService _getService;

    public SpeakingScriptService(
        CreateSpeakingScriptService createService,
        UpdateSpeakingScriptService updateService,
        GetSpeakingScriptService getService)
    {
        _createService = createService;
        _updateService = updateService;
        _getService = getService;
    }

    public Task<ParsePreviewDto> ParseFileDirectAsync(IFormFile file)
        => _createService.ParseFileDirectAsync(file);

    public Task<ParsePreviewDto> ParseScriptFileAsync(int lessonId, IFormFile file, int instructorId)
        => _createService.ParseScriptFileAsync(lessonId, file, instructorId);

    public Task<SpeakingScriptDto> CreateScriptAsync(CreateSpeakingScriptRequest request, int instructorId)
        => _createService.CreateScriptAsync(request, instructorId);

    public Task<SpeakingScriptDto> SaveAndPublishAsync(int lessonId, SaveScriptRequest request, int instructorId)
        => _updateService.SaveAndPublishAsync(lessonId, request, instructorId);

    public Task<SpeakingScriptDto?> UpdateLevelContentAsync(int scriptId, SpeakingLevel level, UpdateLevelContentRequest request, int instructorId)
        => _updateService.UpdateLevelContentAsync(scriptId, level, request, instructorId);

    public Task<bool> DeleteScriptAsync(int lessonId, int instructorId)
        => _updateService.DeleteScriptAsync(lessonId, instructorId);

    public Task<SpeakingScriptDto> UpdateScriptAsync(int scriptId, UpdateSpeakingScriptRequest request, int instructorId)
        => _updateService.UpdateScriptAsync(scriptId, request, instructorId);

    public Task<bool> DeleteScriptByIdAsync(int scriptId, int instructorId)
        => _updateService.DeleteScriptByIdAsync(scriptId, instructorId);

    public Task<SpeakingScriptDto?> GetScriptByLessonAsync(int lessonId, int? instructorId = null)
        => _getService.GetScriptByLessonAsync(lessonId, instructorId);

    public Task<SpeakingScriptLevelDto?> GetLevelContentAsync(int lessonId, SpeakingLevel level, int? instructorId = null)
        => _getService.GetLevelContentAsync(lessonId, level, instructorId);

    public Task<IEnumerable<SpeakingScriptDto>> GetAllScriptsAsync(
        int? courseId,
        SpeakingScope? scope,
        int? moduleId,
        int? lessonId,
        string? search,
        int? instructorId = null)
        => _getService.GetAllScriptsAsync(courseId, scope, moduleId, lessonId, search, instructorId);

    public Task<SpeakingScriptDto?> GetScriptByIdAsync(int scriptId, int? instructorId = null)
        => _getService.GetScriptByIdAsync(scriptId, instructorId);

    public Task<IEnumerable<SpeakingScriptDto>> GetScriptsByCourseAsync(int courseId, int? instructorId = null)
        => _getService.GetScriptsByCourseAsync(courseId, instructorId);
}
