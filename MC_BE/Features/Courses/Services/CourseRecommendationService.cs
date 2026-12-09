using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using MC_BE.Core.Entities;
using MC_BE.Core.Enums;
using MC_BE.Features.Courses.DTOs;
using MC_BE.Features.Courses.Services.Interfaces;
using MC_BE.Shared.Data;
using EnrollmentEntity = global::MC_BE.Core.Entities.Enrollment;

namespace MC_BE.Features.Courses.Services;

public class CourseRecommendationService : ICourseRecommendationService
{
    private readonly SmartMcDbContext _context;
    private readonly ILogger<CourseRecommendationService> _logger;

    public CourseRecommendationService(SmartMcDbContext context, ILogger<CourseRecommendationService> logger)
    {
        _context = context;
        _logger = logger;
    }

    public async Task<List<CourseRecommendationDto>> GetTopRecommendationsAsync(int userId, int top = 3)
    {
        var response = await GetRecommendationsAsync(userId, top);
        return response.Courses;
    }

    public async Task<CourseRecommendationResponse> GetRecommendationsAsync(int userId, int limit = 10)
    {
        if (limit <= 0) limit = 10;

        // 1. Lấy thông tin khảo sát định hướng học tập của học viên (nếu có)
        var preferences = await _context.UserLearningPreferences
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.UserId == userId);

        // 2. Lấy toàn bộ bản ghi Enrollment và tập CourseId đã sở hữu (bất kể trạng thái InProgress/Completed/Expired)
        var userEnrollments = await GetUserEnrollmentsAsync(userId);
        var enrolledCourseIds = ExtractEnrolledCourseIds(userEnrollments);

        // 3. Xác định các khóa học đã hoàn thành để tính điểm bước tiếp theo (NextStepScore)
        var completedCourseIds = await GetCompletedCourseIdsAsync(userId, userEnrollments);

        // 4. Thu thập dữ liệu học tập thực tế (Speaking, Remedial, Forum) để phân tích hồ sơ học viên
        var speakingSubmissions = await _context.SpeakingSubmissions
            .AsNoTracking()
            .Where(s => s.LearnerId == userId)
            .ToListAsync();

        var remedialAssignments = await _context.RemedialAssignmentRecipients
            .AsNoTracking()
            .Include(r => r.Assignment)
            .Where(r => r.StudentId == userId)
            .ToListAsync();

        var forumTopicNames = await GetUserForumTopicsAsync(userId);

        var weakSkills = ExtractLearnerWeakSkills(speakingSubmissions, remedialAssignments, preferences);
        var targetCategories = ExtractTargetCategories(userEnrollments, forumTopicNames, preferences);
        var learnerLevel = DetermineLearnerLevel(userEnrollments, preferences);

        bool hasActualLearningData = userEnrollments.Count > 0 || speakingSubmissions.Count > 0 || remedialAssignments.Count > 0;
        bool isColdStart = !hasActualLearningData;

        // 5. Truy vấn các khóa học PUBLISHED mà học viên CHƯA từng đăng ký / sở hữu
        // Tuyệt đối không fallback về các khóa đã sở hữu nếu không còn khóa nào phù hợp
        var candidateCourses = await GetUnownedPublishedCoursesAsync(enrolledCourseIds);

        if (candidateCourses.Count == 0)
        {
            return BuildRecommendationResponse(
                isColdStart,
                preferences,
                learnerLevel,
                targetCategories,
                weakSkills,
                new List<CourseRecommendationDto>());
        }

        // 6. Tính điểm và xếp hạng các khóa học ứng viên
        var sortedCourses = await ScoreAndRankCandidateCoursesAsync(
            candidateCourses,
            weakSkills,
            targetCategories,
            learnerLevel,
            completedCourseIds,
            isColdStart,
            limit);

        return BuildRecommendationResponse(
            isColdStart,
            preferences,
            learnerLevel,
            targetCategories,
            weakSkills,
            sortedCourses);
    }

    /// <summary>
    /// Lấy toàn bộ bản ghi Enrollment của học viên (bao gồm mọi trạng thái: đang học, hoàn thành, hết hạn).
    /// </summary>
    private async Task<List<EnrollmentEntity>> GetUserEnrollmentsAsync(int userId)
    {
        return await _context.Enrollments
            .AsNoTracking()
            .Include(e => e.Course)
                .ThenInclude(c => c.Category)
            .Where(e => e.LearnerId == userId)
            .ToListAsync();
    }

    /// <summary>
    /// Trích xuất tập hợp CourseId đã đăng ký/sở hữu để loại trừ tuyệt đối khỏi danh sách gợi ý.
    /// </summary>
    private static HashSet<int> ExtractEnrolledCourseIds(IEnumerable<EnrollmentEntity> userEnrollments)
    {
        return userEnrollments
            .Select(e => e.CourseId)
            .ToHashSet();
    }

    /// <summary>
    /// Xác định danh sách CourseId đã hoàn thành (tiến độ >= 80%, trạng thái COMPLETED hoặc có chứng chỉ ACTIVE).
    /// </summary>
    private async Task<HashSet<int>> GetCompletedCourseIdsAsync(int userId, List<EnrollmentEntity> userEnrollments)
    {
        var certificateCourseIds = await _context.Certificates
            .AsNoTracking()
            .Include(c => c.Enrollment)
            .Where(c => c.Enrollment != null && c.Enrollment.LearnerId == userId && c.Status == "ACTIVE")
            .Select(c => c.Enrollment.CourseId)
            .Distinct()
            .ToListAsync();

        return userEnrollments
            .Where(e => e.CompletionPercentage >= 80m || e.Status == "COMPLETED")
            .Select(e => e.CourseId)
            .Union(certificateCourseIds)
            .ToHashSet();
    }

    /// <summary>
    /// Truy vấn danh sách khóa học PUBLISHED chưa có trong danh sách đã đăng ký của học viên.
    /// Chỉ chiếu (project) đúng các cột cần thiết và đếm số lượng ở phía DB để tránh Cartesian Explosion
    /// và tránh tải cột Transcript nặng từ bảng lessons.
    /// </summary>
    private async Task<List<CandidateCourseProjection>> GetUnownedPublishedCoursesAsync(HashSet<int> enrolledCourseIds)
    {
        var query = _context.Courses
            .AsNoTracking()
            .Where(c => c.Status == CourseStatus.PUBLISHED);

        if (enrolledCourseIds.Count > 0)
        {
            query = query.Where(c => !enrolledCourseIds.Contains(c.CourseId));
        }

        return await query
            .Select(c => new CandidateCourseProjection
            {
                CourseId = c.CourseId,
                Title = c.Title,
                Slug = c.Slug,
                Description = c.Description,
                ThumbnailUrl = c.ThumbnailUrl,
                CategoryId = c.CategoryId,
                CategoryName = c.Category != null ? c.Category.CategoryName : null,
                InstructorId = c.InstructorId,
                InstructorName = c.Instructor != null ? c.Instructor.FullName : null,
                Level = c.Level,
                Price = c.Price,
                IsFree = c.IsFree,
                SkillTags = c.SkillTags,
                PrerequisiteCourseId = c.PrerequisiteCourseId,
                PrerequisiteCourseTitle = c.PrerequisiteCourse != null ? c.PrerequisiteCourse.Title : null,
                EnrollmentsCount = c.Enrollments.Count(),
                LessonsCount = c.Lessons.Count(),
                TotalDurationMinutes = c.Lessons.Sum(l => (int?)l.DurationMinutes) ?? 0
            })
            .ToListAsync();
    }

    /// <summary>
    /// Tính điểm phù hợp (TotalScore) và xếp hạng các khóa học chưa sở hữu.
    /// </summary>
    private async Task<List<CourseRecommendationDto>> ScoreAndRankCandidateCoursesAsync(
        List<CandidateCourseProjection> candidateCourses,
        List<SkillWeakness> weakSkills,
        HashSet<string> targetCategories,
        CourseLevel learnerLevel,
        HashSet<int> completedCourseIds,
        bool isColdStart,
        int limit)
    {
        var candidateCourseIds = candidateCourses.Select(course => course.CourseId).ToList();

        var reviewStats = await _context.CourseReviews
            .AsNoTracking()
            .Where(review => candidateCourseIds.Contains(review.CourseId) && review.Status == "PUBLISHED")
            .GroupBy(review => review.CourseId)
            .Select(group => new
            {
                CourseId = group.Key,
                AverageRating = group.Average(review => (double)review.Rating),
                ReviewCount = group.Count()
            })
            .ToDictionaryAsync(item => item.CourseId);

        int maxEnrollments = candidateCourses
            .Select(c => c.EnrollmentsCount)
            .DefaultIfEmpty(1)
            .Max();
        if (maxEnrollments <= 0) maxEnrollments = 1;

        var scoredList = new List<CourseRecommendationDto>(candidateCourses.Count);
        foreach (var course in candidateCourses)
        {
            reviewStats.TryGetValue(course.CourseId, out var courseReviewStats);
            var scoredCourse = ScoreCourse(
                course,
                weakSkills,
                targetCategories,
                learnerLevel,
                completedCourseIds,
                maxEnrollments,
                isColdStart,
                courseReviewStats?.AverageRating ?? 0,
                courseReviewStats?.ReviewCount ?? 0);

            scoredList.Add(scoredCourse);
        }

        return scoredList
            .OrderByDescending(c => c.TotalScore)
            .ThenByDescending(c => c.PopularityScore)
            .Take(limit)
            .ToList();
    }

    private static CourseRecommendationResponse BuildRecommendationResponse(
        bool isColdStart,
        UserLearningPreferences? preferences,
        CourseLevel learnerLevel,
        HashSet<string> targetCategories,
        List<SkillWeakness> weakSkills,
        List<CourseRecommendationDto> courses)
    {
        return new CourseRecommendationResponse
        {
            IsColdStart = isColdStart,
            UserExperienceLevel = preferences?.ExperienceLevel ?? learnerLevel.ToString(),
            TargetCategories = targetCategories.ToList(),
            FocusSkills = weakSkills.Select(w => w.SkillName).ToList(),
            Courses = courses
        };
    }

    private CourseRecommendationDto ScoreCourse(
        CandidateCourseProjection course,
        List<SkillWeakness> weakSkills,
        HashSet<string> targetCategories,
        CourseLevel targetLevel,
        HashSet<int> completedCourseIds,
        int maxEnrollments,
        bool isColdStart,
        double rating,
        int reviewCount)
    {
        // ---------------------------------------------------------------------
        // 1. SkillGapScore (trọng số 0.35, thang 0.0 -> 1.0)
        // ---------------------------------------------------------------------
        var courseSkills = SplitTags(course.SkillTags);
        double skillGapScore = 0.0;
        string? matchedWeakSkillName = null;

        if (weakSkills.Count > 0)
        {
            var matched = new List<SkillWeakness>();
            foreach (var ws in weakSkills)
            {
                if (courseSkills.Any(cs => IsSkillMatch(cs, ws.SkillCode, ws.SkillName)))
                {
                    matched.Add(ws);
                }
            }

            if (matched.Count > 0)
            {
                // Chọn kỹ năng yếu nhất được khóa học hỗ trợ
                var topWeak = matched.OrderByDescending(m => m.Severity).First();
                matchedWeakSkillName = topWeak.SkillName;

                // Nếu khóa học bao phủ hầu hết hoặc tất cả kỹ năng yếu -> 1.0, khớp một phần -> 0.5
                if (matched.Count >= Math.Min(2, weakSkills.Count))
                {
                    skillGapScore = 1.0;
                }
                else
                {
                    skillGapScore = 0.5;
                }
            }
            else
            {
                skillGapScore = 0.0;
            }
        }
        else
        {
            skillGapScore = 0.0;
        }

        // ---------------------------------------------------------------------
        // 2. CategoryAndLevelScore (trọng số 0.30, thang 0.0 -> 1.0)
        // ---------------------------------------------------------------------
        double categoryPoint = 0.0;
        string? matchedCategoryName = null;

        if (!string.IsNullOrWhiteSpace(course.CategoryName))
        {
            if (targetCategories.Any(tc =>
                string.Equals(tc, course.CategoryName, StringComparison.OrdinalIgnoreCase) ||
                course.CategoryName.Contains(tc, StringComparison.OrdinalIgnoreCase) ||
                tc.Contains(course.CategoryName, StringComparison.OrdinalIgnoreCase)))
            {
                categoryPoint = 0.6;
                matchedCategoryName = course.CategoryName;
            }
        }

        if (categoryPoint == 0.0 && targetCategories.Count > 0)
        {
            var found = targetCategories.FirstOrDefault(tc =>
                course.Title.Contains(tc, StringComparison.OrdinalIgnoreCase));
            if (found != null)
            {
                categoryPoint = 0.6;
                matchedCategoryName = found;
            }
        }

        double levelPoint = 0.0;
        bool isAllLevels = course.Level == CourseLevel.ALL_LEVELS;

        if (course.Level.HasValue && course.Level.Value == targetLevel)
        {
            levelPoint = 0.4;
        }
        else if (isAllLevels)
        {
            levelPoint = 0.3;
        }
        else if (targetLevel == CourseLevel.BEGINNER && course.Level == CourseLevel.INTERMEDIATE)
        {
            levelPoint = 0.15;
        }

        double categoryAndLevelScore = Math.Min(1.0, categoryPoint + levelPoint);

        // ---------------------------------------------------------------------
        // 3. NextStepScore (trọng số 0.25, thang 0.0 -> 1.0)
        // ---------------------------------------------------------------------
        double nextStepScore = 0.0;
        string? prerequisiteCourseTitle = null;

        if (course.PrerequisiteCourseId.HasValue && completedCourseIds.Contains(course.PrerequisiteCourseId.Value))
        {
            nextStepScore = 1.0;
            prerequisiteCourseTitle = course.PrerequisiteCourseTitle ?? $"Khóa học #{course.PrerequisiteCourseId.Value}";
        }

        // ---------------------------------------------------------------------
        // 4. PopularityScore (trọng số 0.10, thang 0.0 -> 1.0)
        // ---------------------------------------------------------------------
        int enrollmentsCount = course.EnrollmentsCount;
        double normEnrollment = Math.Min(1.0, (double)enrollmentsCount / maxEnrollments);

        // Use actual learner ratings; keep unrated courses neutral in ranking.
        double normRating = reviewCount > 0 ? Math.Min(1.0, rating / 5.0) : 0.6;

        double popularityScore = Math.Min(1.0, (0.7 * normEnrollment) + (0.3 * normRating));

        // ---------------------------------------------------------------------
        // 5. TotalScore = (0.35 * SkillGapScore) + (0.30 * CategoryAndLevelScore)
        //                + (0.25 * NextStepScore) + (0.10 * PopularityScore)
        // ---------------------------------------------------------------------
        double totalScore = (0.35 * skillGapScore)
            + (0.30 * categoryAndLevelScore)
            + (0.25 * nextStepScore)
            + (0.10 * popularityScore);

        totalScore = Math.Round(Math.Min(1.0, totalScore), 2);

        // ---------------------------------------------------------------------
        // 6. Sinh lý do đề xuất (RecommendationReason)
        // Quy tắc ưu tiên theo yêu cầu:
        // - Nếu NextStepScore == 1.0: "Bước tiếp theo sau khóa [Tên khóa tiên quyết]"
        // - Nếu SkillGapScore >= 0.5: "Giúp cải thiện kỹ năng [Tên kỹ năng yếu]"
        // - Nếu CategoryAndLevelScore >= 0.6: "Phù hợp với định hướng [Tên danh mục] của bạn"
        // - Trường hợp mặc định: "Khóa học nền tảng được đánh giá cao"
        // ---------------------------------------------------------------------
        string recommendationReason;
        if (nextStepScore == 1.0 && !string.IsNullOrEmpty(prerequisiteCourseTitle))
        {
            recommendationReason = $"Bước tiếp theo sau khóa {prerequisiteCourseTitle}";
        }
        else if (skillGapScore >= 0.5 && !string.IsNullOrEmpty(matchedWeakSkillName))
        {
            recommendationReason = $"Giúp cải thiện kỹ năng {matchedWeakSkillName}";
        }
        else if (categoryAndLevelScore >= 0.6 && !string.IsNullOrEmpty(matchedCategoryName))
        {
            recommendationReason = $"Phù hợp với định hướng {matchedCategoryName} của bạn";
        }
        else if (categoryAndLevelScore >= 0.6 && !string.IsNullOrWhiteSpace(course.CategoryName))
        {
            recommendationReason = $"Phù hợp với định hướng {course.CategoryName} của bạn";
        }
        else if (reviewCount > 0)
        {
            recommendationReason = "Khóa học nền tảng được đánh giá cao";
        }
        else
        {
            recommendationReason = "Khóa học phù hợp để khám phá kỹ năng MC tiếp theo";
        }

        // Tính thời lượng hiển thị từ các bài học
        string duration = FormatCourseDuration(course.LessonsCount, course.TotalDurationMinutes);

        // Tính giá gốc và phần trăm giảm giá hiển thị
        decimal price = course.Price;
        decimal originalPrice = price > 0 ? Math.Round(price * 1.25m, 0) : 0m;
        int discountPercent = price > 0 ? 20 : 0;
        return new CourseRecommendationDto
        {
            Id = course.CourseId,
            CourseId = course.CourseId,
            Title = course.Title,
            Slug = course.Slug,
            Description = course.Description,
            ThumbnailUrl = course.ThumbnailUrl,
            CategoryName = course.CategoryName,
            CategoryId = course.CategoryId,
            InstructorName = course.InstructorName ?? "Giảng viên MC Chuyên nghiệp",
            InstructorId = course.InstructorId,
            Level = course.Level?.ToString(),
            Duration = duration,
            Rating = Math.Round(rating, 1),
            ReviewCount = reviewCount,
            Price = price,
            OriginalPrice = originalPrice,
            DiscountPercent = discountPercent,
            IsFree = course.IsFree,
            SkillTags = course.SkillTags,
            PrerequisiteCourseId = course.PrerequisiteCourseId,
            PrerequisiteCourseTitle = course.PrerequisiteCourseTitle,

            TotalScore = totalScore,
            SkillGapScore = Math.Round(skillGapScore, 2),
            CategoryAndLevelScore = Math.Round(categoryAndLevelScore, 2),
            NextStepScore = Math.Round(nextStepScore, 2),
            PopularityScore = Math.Round(popularityScore, 2),
            RecommendationReason = recommendationReason,
            IsColdStartRecommendation = isColdStart
        };
    }

    private static string FormatCourseDuration(int lessonsCount, int totalMinutes)
    {
        if (lessonsCount <= 0) return "Chưa cập nhật";
        if (totalMinutes <= 0) return $"{lessonsCount} bài học";

        int hours = totalMinutes / 60;
        int minutes = totalMinutes % 60;

        if (hours > 0 && minutes > 0)
            return $"{hours} giờ {minutes} phút";
        if (hours > 0)
            return $"{hours} giờ";
        return $"{minutes} phút";
    }

    private async Task<List<string>> GetUserForumTopicsAsync(int userId)
    {
        try
        {
            var userPostTopicIds = await _context.Set<ForumPost>()
                .AsNoTracking()
                .Where(p => p.AuthorId == userId)
                .Select(p => p.TopicId)
                .Distinct()
                .ToListAsync();

            var userCommentTopicIds = await _context.Set<ForumComment>()
                .AsNoTracking()
                .Where(c => c.AuthorId == userId && c.Post != null)
                .Select(c => c.Post.TopicId)
                .Distinct()
                .ToListAsync();

            var combinedTopicIds = userPostTopicIds.Union(userCommentTopicIds).Distinct().ToList();

            if (combinedTopicIds.Count == 0) return new List<string>();

            return await _context.Set<ForumTopic>()
                .AsNoTracking()
                .Where(t => combinedTopicIds.Contains(t.TopicId))
                .Select(t => t.Name)
                .ToListAsync();
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể lấy lịch sử tương tác forum cho user {UserId}", userId);
            return new List<string>();
        }
    }

    private static List<SkillWeakness> ExtractLearnerWeakSkills(
        List<SpeakingSubmission> submissions,
        List<RemedialAssignmentRecipient> remedials,
        UserLearningPreferences? preferences)
    {
        var weaknessMap = new Dictionary<string, SkillWeakness>(StringComparer.OrdinalIgnoreCase);

        // 1. Phân tích từ các bài tập bị giao Remedial Assignment (mức độ nghiêm trọng cao: 3.0)
        foreach (var r in remedials)
        {
            var text = $"{r.Assignment?.Title} {r.Assignment?.Reason}";
            CheckAndAddWeakness(text, "Pronunciation", "Phát âm", 3.0, weaknessMap);
            CheckAndAddWeakness(text, "SpeechRate", "Tốc độ nói", 3.0, weaknessMap);
            CheckAndAddWeakness(text, "Intonation", "Ngữ điệu", 3.0, weaknessMap);
            CheckAndAddWeakness(text, "Improvisation", "Xử lý tình huống", 3.0, weaknessMap);
            CheckAndAddWeakness(text, "StagePresence", "Làm chủ sân khấu", 3.0, weaknessMap);
            CheckAndAddWeakness(text, "VoiceClarity", "Độ tròn vành rõ chữ", 3.0, weaknessMap);
            CheckAndAddWeakness(text, "BreathControl", "Kiểm soát hơi thở", 3.0, weaknessMap);
        }

        // 2. Phân tích từ Speaking Submissions (điểm liệt = 0 hoặc điểm < 70)
        foreach (var sub in submissions)
        {
            double severity = 0.0;
            if (sub.Score.HasValue && sub.Score.Value == 0m)
            {
                severity = 3.5; // Điểm liệt = 0
            }
            else if (sub.Score.HasValue && sub.Score.Value < 70m)
            {
                severity = 2.0; // Điểm yếu dưới trung bình
            }

            if (severity > 0)
            {
                // Kiểm tra Rubric Scores được nhúng trong Feedback: <!--RUBRIC_SCORES:(.*?)-->
                if (!string.IsNullOrWhiteSpace(sub.Feedback))
                {
                    var match = Regex.Match(sub.Feedback, @"<!--RUBRIC_SCORES:(.*?)-->", RegexOptions.Singleline);
                    if (match.Success)
                    {
                        var rubricRaw = match.Groups[1].Value;
                        CheckAndAddWeakness(rubricRaw, "Pronunciation", "Phát âm", severity, weaknessMap);
                        CheckAndAddWeakness(rubricRaw, "SpeechRate", "Tốc độ nói", severity, weaknessMap);
                        CheckAndAddWeakness(rubricRaw, "Intonation", "Ngữ điệu", severity, weaknessMap);
                        CheckAndAddWeakness(rubricRaw, "Improvisation", "Xử lý tình huống", severity, weaknessMap);
                    }
                }

                var text = $"{sub.Note} {sub.Feedback}";
                CheckAndAddWeakness(text, "Pronunciation", "Phát âm", severity, weaknessMap);
                CheckAndAddWeakness(text, "SpeechRate", "Tốc độ nói", severity, weaknessMap);
                CheckAndAddWeakness(text, "Intonation", "Ngữ điệu", severity, weaknessMap);
                CheckAndAddWeakness(text, "Improvisation", "Xử lý tình huống", severity, weaknessMap);
                CheckAndAddWeakness(text, "BreathControl", "Kiểm soát hơi thở", severity, weaknessMap);
            }
        }

        // 3. Kết hợp FocusSkills từ UserLearningPreferences nếu học viên đã chọn trong khảo sát
        if (preferences != null && !string.IsNullOrWhiteSpace(preferences.FocusSkills))
        {
            var prefSkills = SplitTags(preferences.FocusSkills);
            foreach (var fs in prefSkills)
            {
                string skillName = TranslateSkillName(fs);
                // Nếu chưa có từ bài tập thực tế, thêm vào với severity 1.5 làm tín hiệu định hướng
                if (!weaknessMap.ContainsKey(fs))
                {
                    weaknessMap[fs] = new SkillWeakness(fs, skillName, 1.5);
                }
            }
        }

        return weaknessMap.Values.OrderByDescending(w => w.Severity).ToList();
    }

    private static void CheckAndAddWeakness(
        string text,
        string skillCode,
        string skillName,
        double severity,
        Dictionary<string, SkillWeakness> map)
    {
        if (string.IsNullOrWhiteSpace(text)) return;

        if (text.Contains(skillCode, StringComparison.OrdinalIgnoreCase) ||
            text.Contains(skillName, StringComparison.OrdinalIgnoreCase))
        {
            if (map.TryGetValue(skillCode, out var existing))
            {
                existing.Severity = Math.Max(existing.Severity, severity);
            }
            else
            {
                map[skillCode] = new SkillWeakness(skillCode, skillName, severity);
            }
        }
    }

    private static HashSet<string> ExtractTargetCategories(
        List<EnrollmentEntity> enrollments,
        List<string> forumTopics,
        UserLearningPreferences? preferences)
    {
        var set = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        // Từ khóa học đã đăng ký
        foreach (var e in enrollments)
        {
            if (e.Course?.Category != null && !string.IsNullOrWhiteSpace(e.Course.Category.CategoryName))
            {
                set.Add(e.Course.Category.CategoryName);
            }
        }

        // Từ Forum topics
        foreach (var topic in forumTopics)
        {
            if (!string.IsNullOrWhiteSpace(topic))
            {
                set.Add(topic);
            }
        }

        // Từ khảo sát UserLearningPreferences
        if (preferences != null && !string.IsNullOrWhiteSpace(preferences.TargetCategories))
        {
            var prefCats = SplitTags(preferences.TargetCategories);
            foreach (var c in prefCats)
            {
                set.Add(c);
            }
        }

        return set;
    }

    private static CourseLevel DetermineLearnerLevel(
        List<EnrollmentEntity> enrollments,
        UserLearningPreferences? preferences)
    {
        // Nếu user có khảo sát kinh nghiệm thì ưu tiên
        if (preferences != null && !string.IsNullOrWhiteSpace(preferences.ExperienceLevel))
        {
            if (Enum.TryParse<CourseLevel>(preferences.ExperienceLevel, true, out var prefLvl))
            {
                return prefLvl;
            }
            if (preferences.ExperienceLevel.Contains("Beginner", StringComparison.OrdinalIgnoreCase))
                return CourseLevel.BEGINNER;
            if (preferences.ExperienceLevel.Contains("Intermediate", StringComparison.OrdinalIgnoreCase))
                return CourseLevel.INTERMEDIATE;
            if (preferences.ExperienceLevel.Contains("Advanced", StringComparison.OrdinalIgnoreCase))
                return CourseLevel.ADVANCED;
        }

        // Nếu học viên đã học các khóa
        if (enrollments.Count > 0)
        {
            var maxEnrolledLevel = enrollments
                .Select(e => e.Course?.Level)
                .Where(l => l.HasValue && l.Value != CourseLevel.ALL_LEVELS)
                .OrderByDescending(l => l)
                .FirstOrDefault();

            if (maxEnrolledLevel.HasValue)
            {
                return maxEnrolledLevel.Value;
            }
        }

        // Mặc định ưu tiên Beginner cho học viên mới
        return CourseLevel.BEGINNER;
    }

    private static bool IsSkillMatch(string courseSkill, string weakCode, string weakName)
    {
        return string.Equals(courseSkill, weakCode, StringComparison.OrdinalIgnoreCase) ||
               string.Equals(courseSkill, weakName, StringComparison.OrdinalIgnoreCase) ||
               courseSkill.Contains(weakCode, StringComparison.OrdinalIgnoreCase) ||
               courseSkill.Contains(weakName, StringComparison.OrdinalIgnoreCase) ||
               weakCode.Contains(courseSkill, StringComparison.OrdinalIgnoreCase);
    }

    private static string TranslateSkillName(string skill)
    {
        return skill.ToLowerInvariant() switch
        {
            "pronunciation" => "Phát âm & thanh điệu",
            "speechrate" => "Tốc độ & nhịp điệu",
            "intonation" => "Ngữ điệu & cảm xúc",
            "improvisation" => "Xử lý tình huống",
            "stagepresence" => "Làm chủ sân khấu",
            "breathcontrol" => "Kiểm soát hơi thở",
            "voiceclarity" => "Độ rõ và vang của giọng",
            _ => skill
        };
    }

    private static List<string> SplitTags(string? tags)
    {
        if (string.IsNullOrWhiteSpace(tags)) return new();
        return tags.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries).ToList();
    }

    private sealed class CandidateCourseProjection
    {
        public int CourseId { get; init; }
        public string Title { get; init; } = string.Empty;
        public string? Slug { get; init; }
        public string? Description { get; init; }
        public string? ThumbnailUrl { get; init; }
        public int? CategoryId { get; init; }
        public string? CategoryName { get; init; }
        public int InstructorId { get; init; }
        public string? InstructorName { get; init; }
        public CourseLevel? Level { get; init; }
        public decimal Price { get; init; }
        public bool IsFree { get; init; }
        public string? SkillTags { get; init; }
        public int? PrerequisiteCourseId { get; init; }
        public string? PrerequisiteCourseTitle { get; init; }
        public int EnrollmentsCount { get; init; }
        public int LessonsCount { get; init; }
        public int TotalDurationMinutes { get; init; }
    }

    private class SkillWeakness
    {
        public string SkillCode { get; set; }
        public string SkillName { get; set; }
        public double Severity { get; set; }

        public SkillWeakness(string code, string name, double severity)
        {
            SkillCode = code;
            SkillName = name;
            Severity = severity;
        }
    }
}
