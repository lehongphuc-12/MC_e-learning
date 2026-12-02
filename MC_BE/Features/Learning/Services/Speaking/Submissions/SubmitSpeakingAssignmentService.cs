using MC_BE.Core.Entities;
using MC_BE.Core.Enums;
using MC_BE.Features.Courses.Services.Interfaces;
using MC_BE.Features.Learning.DTOs;
using MC_BE.Features.Learning.Repositories.Interfaces;
using MC_BE.Features.Learning.Services.Interfaces;
using MC_BE.Features.Learning.Services.Speaking.Rubrics;
using MC_BE.Shared.Repositories.Interfaces;
using MC_BE.Shared.Services.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using EnrollmentEntity = global::MC_BE.Core.Entities.Enrollment;

namespace MC_BE.Features.Learning.Services.Speaking.Submissions;

/// <summary>
/// Học viên nộp bài audio/video lên Cloudinary và kiểm tra điều kiện nộp lại (7 ngày / bổ trợ / điểm liệt).
/// </summary>
public class SubmitSpeakingAssignmentService
{
    private static readonly string[] AudioExtensions = { ".mp3", ".wav", ".m4a", ".ogg", ".webm", ".aac" };
    private static readonly string[] VideoExtensions = { ".mp4", ".mov", ".webm", ".m4v" };

    private readonly ISpeakingSubmissionRepository _submissionRepository;
    private readonly ISpeakingScriptRepository _scriptRepository;
    private readonly IGenericRepository<Lesson> _lessonRepository;
    private readonly IGenericRepository<EnrollmentEntity> _enrollmentRepository;
    private readonly IGenericRepository<LessonProgress> _lessonProgressRepository;
    private readonly ICloudinaryService _cloudinaryService;
    private readonly IUnitOfWork _unitOfWork;
    private readonly ILogger<SubmitSpeakingAssignmentService> _logger;
    private readonly ICourseLearningAccessService _courseAccess;
    private readonly IRemedialAssignmentService _remedialAssignments;

    public SubmitSpeakingAssignmentService(
        ISpeakingSubmissionRepository submissionRepository,
        ISpeakingScriptRepository scriptRepository,
        IGenericRepository<Lesson> lessonRepository,
        IGenericRepository<EnrollmentEntity> enrollmentRepository,
        IGenericRepository<LessonProgress> lessonProgressRepository,
        ICloudinaryService cloudinaryService,
        IUnitOfWork unitOfWork,
        ILogger<SubmitSpeakingAssignmentService> logger,
        ICourseLearningAccessService courseAccess,
        IRemedialAssignmentService remedialAssignments)
    {
        _submissionRepository = submissionRepository;
        _scriptRepository = scriptRepository;
        _lessonRepository = lessonRepository;
        _enrollmentRepository = enrollmentRepository;
        _lessonProgressRepository = lessonProgressRepository;
        _cloudinaryService = cloudinaryService;
        _unitOfWork = unitOfWork;
        _logger = logger;
        _courseAccess = courseAccess;
        _remedialAssignments = remedialAssignments;
    }

    public async Task<SpeakingSubmissionResponseDto> SubmitSpeakingAssignmentAsync(int learnerId, CreateSpeakingSubmissionRequest request)
    {
        try
        {
            var extension = ValidateUploadedFile(request);
            var (courseId, scriptId, lessonId, script, lesson) = await ResolveTargetAssignmentAsync(request);

            ValidateFormatAndSize(request, extension, script?.SubmissionFormat);

            if (courseId <= 0 || !await _courseAccess.CanAccessCourseAsync(courseId, learnerId, isAdmin: false))
            {
                throw new InvalidOperationException("Bạn không có quyền truy cập khóa học này.");
            }

            var enrollments = await _enrollmentRepository.FindAsync(e => e.LearnerId == learnerId && e.CourseId == courseId);
            if (!enrollments.Any())
            {
                throw new InvalidOperationException("You must be enrolled in this course to submit assignments.");
            }

            if (script?.IsRemedial == true &&
                (!await _remedialAssignments.CanAccessContentAsync(learnerId, "SPEAKING", script.ScriptId) ||
                 !await _remedialAssignments.CanStartAttemptAsync(learnerId, "SPEAKING", script.ScriptId)))
            {
                throw new InvalidOperationException("Bài bổ trợ đã hết lượt, đã hoàn thành hoặc khóa học hiện không còn quyền truy cập.");
            }

            await ValidateVideoCompletionRequirementAsync(learnerId, courseId, script, lesson, lessonId);
            var hasOfficialRetake = await ValidateResubmissionEligibilityAsync(learnerId, scriptId, lessonId, script);

            var uploadResult = await _cloudinaryService.UploadVideoAsync(request.AudioFile, "speaking_submissions");
            if (uploadResult == null || string.IsNullOrEmpty(uploadResult.SecureUrl?.ToString()))
            {
                throw new InvalidOperationException("Failed to upload audio file to storage.");
            }

            var rawNote = request.Note?.Trim() ?? string.Empty;
            var encodedNote = EncodeSelectedLevelNote(rawNote, request.SelectedLevel, script);
            var studentNote = !string.IsNullOrWhiteSpace(request.StudentNote)
                ? request.StudentNote.Trim()
                : (!string.IsNullOrWhiteSpace(rawNote) ? rawNote : null);

            var submission = new SpeakingSubmission
            {
                ScriptId = scriptId,
                LessonId = lessonId,
                LearnerId = learnerId,
                AudioUrl = uploadResult.SecureUrl.ToString(),
                Note = encodedNote,
                StudentNote = studentNote,
                Status = SpeakingSubmissionStatus.SUBMITTED,
                SubmittedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            await _submissionRepository.AddAsync(submission);
            await _unitOfWork.SaveChangesAsync();

            if (script?.IsRemedial == true)
            {
                await _remedialAssignments.RecordAttemptResultAsync(learnerId, "SPEAKING", script.ScriptId, passed: false);
            }
            else if (hasOfficialRetake && script != null)
            {
                await _remedialAssignments.ConsumeSpeakingRetakeGrantAsync(learnerId, script.ScriptId);
            }

            var fullSubmission = await _submissionRepository.GetByIdWithDetailsAsync(submission.SubmissionId);
            var (attemptNumber, totalAttempts) = await GetSpeakingSubmissionsService.ResolveAttemptCountsAsync(
                _submissionRepository, learnerId, submission.SubmissionId, scriptId, lessonId);

            return SpeakingDtoMapper.MapSubmissionToResponseDto(fullSubmission ?? submission, attemptNumber, totalAttempts);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error in SubmitSpeakingAssignmentAsync: {Message}", ex.Message);
            throw;
        }
    }

    private string ValidateUploadedFile(CreateSpeakingSubmissionRequest request)
    {
        if (request.AudioFile == null || request.AudioFile.Length == 0)
        {
            throw new ArgumentException("Audio file is required.");
        }

        var extension = Path.GetExtension(request.AudioFile.FileName).ToLowerInvariant();
        if (!AudioExtensions.Contains(extension) && !VideoExtensions.Contains(extension))
        {
            throw new ArgumentException("Invalid audio file format. Only supported audio or video formats are allowed.");
        }

        return extension;
    }

    private static void ValidateFormatAndSize(CreateSpeakingSubmissionRequest request, string extension, string? rawFormat)
    {
        var submissionFormat = SpeakingSubmissionFormats.Normalize(rawFormat);
        var isVideoUpload = extension is ".mp4" or ".mov" or ".m4v" ||
                            (extension == ".webm" &&
                             (submissionFormat == SpeakingSubmissionFormats.Video ||
                              request.AudioFile.ContentType.StartsWith("video/", StringComparison.OrdinalIgnoreCase)));

        if (submissionFormat == SpeakingSubmissionFormats.Audio && !AudioExtensions.Contains(extension))
        {
            throw new ArgumentException("Bài tập nói này chỉ chấp nhận nộp file âm thanh (.mp3, .wav, .m4a, .ogg, .webm, .aac).");
        }

        if (submissionFormat == SpeakingSubmissionFormats.Video && !VideoExtensions.Contains(extension))
        {
            throw new ArgumentException("Bài tập nói này chỉ chấp nhận nộp file video (.mp4, .mov, .webm, .m4v).");
        }

        const long maxAudioBytes = 50L * 1024 * 1024;
        const long maxVideoBytes = 150L * 1024 * 1024;
        if (isVideoUpload && request.AudioFile.Length > maxVideoBytes)
        {
            throw new ArgumentException("Dung lượng file video không được vượt quá 150MB.");
        }
        if (!isVideoUpload && request.AudioFile.Length > maxAudioBytes)
        {
            throw new ArgumentException("Dung lượng file âm thanh không được vượt quá 50MB.");
        }
    }

    private async Task<(int CourseId, int? ScriptId, int? LessonId, SpeakingScript? Script, Lesson? Lesson)> ResolveTargetAssignmentAsync(
        CreateSpeakingSubmissionRequest request)
    {
        int courseId = 0;
        int? scriptId = request.ScriptId;
        int? lessonId = request.LessonId;
        SpeakingScript? script = null;
        Lesson? lesson = null;

        if (scriptId.HasValue && scriptId.Value > 0)
        {
            script = await _scriptRepository.GetByIdWithDetailsAsync(scriptId.Value)
                ?? throw new KeyNotFoundException($"Không tìm thấy bài tập nói với ID {scriptId.Value}.");

            courseId = script.CourseId != 0 ? script.CourseId : (script.Lesson?.CourseId ?? 0);
            if (script.LessonId.HasValue)
            {
                lessonId = script.LessonId.Value;
            }
            else if (lessonId.HasValue)
            {
                var reqLesson = await _lessonRepository.GetByIdAsync(lessonId.Value);
                if (reqLesson != null && reqLesson.CourseId == courseId && reqLesson.LessonType == LessonType.ASSIGNMENT)
                {
                    lesson = reqLesson;
                }
                else if (script.Scope is SpeakingScope.FINAL or SpeakingScope.CHAPTER)
                {
                    lessonId = null;
                }
            }
        }
        else if (lessonId.HasValue && lessonId.Value > 0)
        {
            lesson = (await _lessonRepository.FindAsync(l => l.LessonId == lessonId.Value, l => l.Course)).FirstOrDefault()
                ?? throw new KeyNotFoundException($"Lesson with ID {lessonId.Value} was not found.");
            courseId = lesson.CourseId;
            script = await _scriptRepository.GetByLessonIdAsync(lessonId.Value);
            if (script != null) scriptId = script.ScriptId;
        }
        else
        {
            throw new ArgumentException("Vui lòng cung cấp LessonId hoặc ScriptId để nộp bài nói.");
        }

        return (courseId, scriptId, lessonId, script, lesson);
    }

    private async Task ValidateVideoCompletionRequirementAsync(
        int learnerId,
        int courseId,
        SpeakingScript? script,
        Lesson? lesson,
        int? lessonId)
    {
        var scope = script?.Scope ?? (lesson?.LessonType == LessonType.ASSIGNMENT ? SpeakingScope.FINAL : SpeakingScope.LESSON);

        if (scope == SpeakingScope.FINAL)
        {
            var allLessons = await _lessonRepository.GetQueryable().AsNoTracking()
                .Include(l => l.CourseMaterials)
                .Where(l => l.CourseId == courseId && l.Status == LessonStatus.ACTIVE && !l.IsRemedial &&
                            l.LessonType != LessonType.ASSIGNMENT && (!lessonId.HasValue || l.LessonId != lessonId.Value))
                .ToListAsync();

            var videoIds = ExtractVideoLessonIds(allLessons);
            if (videoIds.Count > 0 && await CountCompletedVideosAsync(learnerId, courseId, videoIds) < videoIds.Count)
            {
                throw new InvalidOperationException("Vui lòng hoàn thành toàn bộ video bài học trước khi nộp bài thi nói cuối khóa.");
            }
        }
        else if (scope == SpeakingScope.CHAPTER)
        {
            var targetModuleId = script?.ModuleId ?? lesson?.ModuleId;
            if (targetModuleId is > 0)
            {
                var chapterLessons = await _lessonRepository.GetQueryable().AsNoTracking()
                    .Include(l => l.CourseMaterials)
                    .Where(l => l.ModuleId == targetModuleId.Value && l.Status == LessonStatus.ACTIVE && !l.IsRemedial &&
                                l.LessonType != LessonType.ASSIGNMENT && (!lessonId.HasValue || l.LessonId != lessonId.Value))
                    .ToListAsync();

                var videoIds = ExtractVideoLessonIds(chapterLessons);
                if (videoIds.Count > 0 && await CountCompletedVideosAsync(learnerId, courseId, videoIds) < videoIds.Count)
                {
                    throw new InvalidOperationException("Vui lòng hoàn thành tất cả video bài học trong chương trước khi nộp bài luyện nói.");
                }
            }
        }
        else if (lessonId is > 0)
        {
            lesson ??= await _lessonRepository.GetQueryable().AsNoTracking()
                .Include(l => l.CourseMaterials)
                .FirstOrDefaultAsync(l => l.LessonId == lessonId.Value);

            var hasVideo = lesson != null && lesson.LessonType != LessonType.ASSIGNMENT &&
                (lesson.CourseMaterials.Any(m => m.MaterialType == MaterialType.VIDEO && (!string.IsNullOrEmpty(m.ObjectKey) || !string.IsNullOrEmpty(m.FileUrl))) ||
                 lesson.LessonType == LessonType.VIDEO);

            if (hasVideo)
            {
                var progress = (await _lessonProgressRepository.FindAsync(
                    p => p.LessonId == lessonId.Value && p.Enrollment.LearnerId == learnerId && p.Enrollment.CourseId == courseId)).FirstOrDefault();
                if (progress == null || (!progress.IsCompleted && progress.Status != LessonProgressStatus.COMPLETED))
                {
                    throw new InvalidOperationException("Vui lòng hoàn thành video bài học trước khi nộp bài luyện nói.");
                }
            }
        }
    }

    private static List<int> ExtractVideoLessonIds(IEnumerable<Lesson> lessons)
        => lessons.Where(l => l.CourseMaterials.Any(m => m.MaterialType == MaterialType.VIDEO &&
                (!string.IsNullOrEmpty(m.ObjectKey) || !string.IsNullOrEmpty(m.FileUrl))) || l.LessonType == LessonType.VIDEO)
            .Select(l => l.LessonId)
            .ToList();

    private async Task<int> CountCompletedVideosAsync(int learnerId, int courseId, List<int> videoLessonIds)
    {
        var completed = await _lessonProgressRepository.GetQueryable().AsNoTracking()
            .Where(p => p.Enrollment.LearnerId == learnerId && p.Enrollment.CourseId == courseId &&
                        videoLessonIds.Contains(p.LessonId) && (p.IsCompleted || p.Status == LessonProgressStatus.COMPLETED))
            .Select(p => p.LessonId).Distinct().ToListAsync();
        return completed.Count;
    }

    private async Task<bool> ValidateResubmissionEligibilityAsync(int learnerId, int? scriptId, int? lessonId, SpeakingScript? script)
    {
        SpeakingSubmission? existingSubmission = null;
        if (scriptId.HasValue) existingSubmission = await _submissionRepository.GetLatestByLearnerAndScriptAsync(learnerId, scriptId.Value);
        if (existingSubmission == null && lessonId.HasValue) existingSubmission = await _submissionRepository.GetLatestByLearnerAndLessonAsync(learnerId, lessonId.Value);

        var hasOfficialRetake = script != null && !script.IsRemedial &&
            await _remedialAssignments.HasSpeakingRetakeGrantAsync(learnerId, script.ScriptId);

        if (script != null && !script.IsRemedial && script.DueAt.HasValue && script.DueAt.Value <= DateTime.UtcNow && !hasOfficialRetake)
        {
            throw new InvalidOperationException("Hạn nộp bài Speaking đã qua. Hãy liên hệ giảng viên để được giao bài bổ trợ và mở lượt nộp mới trong 7 ngày.");
        }

        var passingThreshold = script?.PassingScore > 0 ? script.PassingScore : 80m;
        var hasPassedOfficialSubmission = script != null && !script.IsRemedial &&
            (await _submissionRepository.FindAsync(s => s.LearnerId == learnerId && s.ScriptId == script.ScriptId && s.Status == SpeakingSubmissionStatus.GRADED && s.Score >= passingThreshold))
                .Any(s => ManageGradingRubricService.IsSubmissionActuallyPassed(s, passingThreshold));

        if (hasPassedOfficialSubmission)
        {
            throw new InvalidOperationException("Bạn đã đạt bài Speaking này; không cần làm bài bổ trợ hoặc nộp lại.");
        }

        if (existingSubmission != null)
        {
            if (existingSubmission.Score == null || existingSubmission.Status == SpeakingSubmissionStatus.SUBMITTED)
            {
                throw new InvalidOperationException("Bài nộp của bạn đang chờ giảng viên chấm, không thể nộp lại lúc này.");
            }

            if (script?.IsRemedial != true && ManageGradingRubricService.IsSubmissionActuallyPassed(existingSubmission, passingThreshold))
            {
                throw new InvalidOperationException("Bạn đã đạt yêu cầu bài thi nói này (≥ 80 điểm và không có tiêu chí điểm liệt), không cần nộp lại.");
            }
        }

        return hasOfficialRetake;
    }

    private static string EncodeSelectedLevelNote(string rawNote, string? selectedLevel, SpeakingScript? script)
    {
        if (!string.IsNullOrWhiteSpace(selectedLevel))
        {
            var cleanLevel = selectedLevel.Trim().ToUpperInvariant();
            return $"[LEVEL:{cleanLevel}]{(string.IsNullOrWhiteSpace(rawNote) ? "" : " " + rawNote)}";
        }

        if (script?.Levels != null && script.Levels.Count > 0)
        {
            return $"[LEVEL:BEGINNER]{(string.IsNullOrWhiteSpace(rawNote) ? "" : " " + rawNote)}";
        }

        return rawNote;
    }
}
