using MC_BE.Features.Learning.DTOs;
using MC_BE.Features.Learning.Repositories.Interfaces;

namespace MC_BE.Features.Learning.Services.Speaking.Submissions;

/// <summary>
/// Lấy danh sách bài nộp, chi tiết bài nộp và lịch sử các lần nộp cho Học viên & Giảng viên.
/// </summary>
public class GetSpeakingSubmissionsService
{
    private readonly ISpeakingSubmissionRepository _submissionRepository;

    public GetSpeakingSubmissionsService(ISpeakingSubmissionRepository submissionRepository)
    {
        _submissionRepository = submissionRepository;
    }

    public async Task<SpeakingSubmissionResponseDto?> GetLatestSubmissionByLessonAsync(int learnerId, int lessonId)
    {
        var submission = await _submissionRepository.GetLatestByLearnerAndLessonAsync(learnerId, lessonId);
        return submission != null ? SpeakingDtoMapper.MapSubmissionToResponseDto(submission) : null;
    }

    public async Task<SpeakingSubmissionResponseDto?> GetLatestSubmissionByScriptAsync(int learnerId, int scriptId)
    {
        var submission = await _submissionRepository.GetLatestByLearnerAndScriptAsync(learnerId, scriptId);
        return submission != null ? SpeakingDtoMapper.MapSubmissionToResponseDto(submission) : null;
    }

    public async Task<IEnumerable<SpeakingSubmissionResponseDto>> GetMySubmissionsAsync(int learnerId)
    {
        var submissions = await _submissionRepository.GetSubmissionsByLearnerAsync(learnerId);
        return submissions.Select(s => SpeakingDtoMapper.MapSubmissionToResponseDto(s));
    }

    public async Task<IEnumerable<SpeakingSubmissionResponseDto>> GetSubmissionsForInstructorAsync(int instructorId)
    {
        var submissions = await _submissionRepository.GetSubmissionsByInstructorAsync(instructorId);
        return submissions.Select(s => SpeakingDtoMapper.MapSubmissionToResponseDto(s));
    }

    public async Task<IEnumerable<SpeakingSubmissionResponseDto>> GetSubmissionsByCourseForInstructorAsync(int instructorId, int courseId)
    {
        var submissions = await _submissionRepository.GetSubmissionsByCourseAsync(courseId);
        var filtered = submissions.Where(s =>
            s.Lesson?.Course?.InstructorId == instructorId ||
            s.SpeakingScript?.Course?.InstructorId == instructorId);
        return filtered.Select(s => SpeakingDtoMapper.MapSubmissionToResponseDto(s));
    }

    public async Task<SpeakingSubmissionResponseDto?> GetSubmissionByIdAsync(int submissionId, int userId, bool isInstructorOrAdmin)
    {
        var submission = await _submissionRepository.GetByIdWithDetailsAsync(submissionId);
        if (submission == null) return null;

        if (submission.LearnerId != userId && !isInstructorOrAdmin)
        {
            var courseInstructorId = submission.Lesson?.Course?.InstructorId
                ?? submission.SpeakingScript?.Course?.InstructorId;
            if (courseInstructorId != userId)
            {
                throw new UnauthorizedAccessException("Bạn không có quyền xem chi tiết bài nộp này.");
            }
        }

        var (attemptNumber, totalAttempts) = await ResolveAttemptCountsAsync(
            _submissionRepository, submission.LearnerId, submissionId, submission.ScriptId, submission.LessonId);

        return SpeakingDtoMapper.MapSubmissionToResponseDto(submission, attemptNumber, totalAttempts);
    }

    public async Task<IEnumerable<SpeakingSubmissionHistoryDto>> GetSubmissionHistoryByScriptAsync(int learnerId, int scriptId)
    {
        var subs = (await _submissionRepository.GetSubmissionsByLearnerAndScriptAsync(learnerId, scriptId)).ToList();
        return subs.Select((s, index) => SpeakingDtoMapper.MapSubmissionToHistoryDto(s, index + 1))
            .OrderByDescending(h => h.AttemptNumber)
            .ToList();
    }

    public async Task<IEnumerable<SpeakingSubmissionHistoryDto>> GetSubmissionHistoryByLessonAsync(int learnerId, int lessonId)
    {
        var subs = (await _submissionRepository.GetSubmissionsByLearnerAndLessonAsync(learnerId, lessonId)).ToList();
        return subs.Select((s, index) => SpeakingDtoMapper.MapSubmissionToHistoryDto(s, index + 1))
            .OrderByDescending(h => h.AttemptNumber)
            .ToList();
    }

    internal static async Task<(int AttemptNumber, int TotalAttempts)> ResolveAttemptCountsAsync(
        ISpeakingSubmissionRepository repository,
        int learnerId,
        int submissionId,
        int? scriptId,
        int? lessonId)
    {
        if (scriptId.HasValue)
        {
            var all = (await repository.GetSubmissionsByLearnerAndScriptAsync(learnerId, scriptId.Value)).ToList();
            var total = all.Count > 0 ? all.Count : 1;
            var idx = all.FindIndex(s => s.SubmissionId == submissionId);
            return (idx >= 0 ? idx + 1 : total, total);
        }

        if (lessonId.HasValue)
        {
            var all = (await repository.GetSubmissionsByLearnerAndLessonAsync(learnerId, lessonId.Value)).ToList();
            var total = all.Count > 0 ? all.Count : 1;
            var idx = all.FindIndex(s => s.SubmissionId == submissionId);
            return (idx >= 0 ? idx + 1 : total, total);
        }

        return (1, 1);
    }
}
