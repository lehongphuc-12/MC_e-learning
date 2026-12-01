using MC_BE.Features.Learning.DTOs;
using MC_BE.Features.Learning.Services.Interfaces;
using MC_BE.Features.Learning.Services.Speaking.Submissions;

namespace MC_BE.Features.Learning.Services;

/// <summary>
/// Facade điều phối ISpeakingSubmissionService sang Submit / Get / GradeSpeakingSubmissionService.
/// </summary>
public class SpeakingSubmissionService : ISpeakingSubmissionService
{
    private readonly SubmitSpeakingAssignmentService _submitService;
    private readonly GetSpeakingSubmissionsService _getService;
    private readonly GradeSpeakingSubmissionService _gradeService;

    public SpeakingSubmissionService(
        SubmitSpeakingAssignmentService submitService,
        GetSpeakingSubmissionsService getService,
        GradeSpeakingSubmissionService gradeService)
    {
        _submitService = submitService;
        _getService = getService;
        _gradeService = gradeService;
    }

    public Task<SpeakingSubmissionResponseDto> SubmitSpeakingAssignmentAsync(int learnerId, CreateSpeakingSubmissionRequest request)
        => _submitService.SubmitSpeakingAssignmentAsync(learnerId, request);

    public Task<SpeakingSubmissionResponseDto?> GetLatestSubmissionByLessonAsync(int learnerId, int lessonId)
        => _getService.GetLatestSubmissionByLessonAsync(learnerId, lessonId);

    public Task<SpeakingSubmissionResponseDto?> GetLatestSubmissionByScriptAsync(int learnerId, int scriptId)
        => _getService.GetLatestSubmissionByScriptAsync(learnerId, scriptId);

    public Task<IEnumerable<SpeakingSubmissionResponseDto>> GetMySubmissionsAsync(int learnerId)
        => _getService.GetMySubmissionsAsync(learnerId);

    public Task<SpeakingSubmissionResponseDto?> GetSubmissionByIdAsync(int submissionId, int userId, bool isInstructorOrAdmin)
        => _getService.GetSubmissionByIdAsync(submissionId, userId, isInstructorOrAdmin);

    public Task<IEnumerable<SpeakingSubmissionHistoryDto>> GetSubmissionHistoryByScriptAsync(int learnerId, int scriptId)
        => _getService.GetSubmissionHistoryByScriptAsync(learnerId, scriptId);

    public Task<IEnumerable<SpeakingSubmissionHistoryDto>> GetSubmissionHistoryByLessonAsync(int learnerId, int lessonId)
        => _getService.GetSubmissionHistoryByLessonAsync(learnerId, lessonId);

    public Task<IEnumerable<SpeakingSubmissionResponseDto>> GetSubmissionsForInstructorAsync(int instructorId)
        => _getService.GetSubmissionsForInstructorAsync(instructorId);

    public Task<IEnumerable<SpeakingSubmissionResponseDto>> GetSubmissionsByCourseForInstructorAsync(int instructorId, int courseId)
        => _getService.GetSubmissionsByCourseForInstructorAsync(instructorId, courseId);

    public Task<SpeakingSubmissionResponseDto?> GradeSubmissionAsync(int instructorId, int submissionId, GradeSpeakingSubmissionRequest request)
        => _gradeService.GradeSubmissionAsync(instructorId, submissionId, request);
}
