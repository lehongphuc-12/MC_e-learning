using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace MC_BE.Features.Courses.DTOs;

public class ChatHistoryItemDto
{
    [JsonPropertyName("role")]
    public string Role { get; set; } = string.Empty;

    [JsonPropertyName("content")]
    public string Content { get; set; } = string.Empty;
}

public class MentorChatRequestDto
{
    [Required(ErrorMessage = "Nội dung câu hỏi không được để trống.")]
    [JsonPropertyName("message")]
    public string Message { get; set; } = string.Empty;

    [JsonPropertyName("lesson_id")]
    public int? LessonId { get; set; }

    [JsonPropertyName("active_lesson_id")]
    public int? ActiveLessonId { get; set; }

    [Range(1, 12, ErrorMessage = "top_k phải nằm trong khoảng từ 1 đến 12.")]
    [JsonPropertyName("top_k")]
    public int TopK { get; set; } = 4;

    [JsonPropertyName("history")]
    public List<ChatHistoryItemDto>? History { get; set; }
}

public class PythonChatRequest
{
    [JsonPropertyName("course_id")]
    public int CourseId { get; set; }

    [JsonPropertyName("message")]
    public string Message { get; set; } = string.Empty;

    [JsonPropertyName("lesson_id")]
    public int? LessonId { get; set; }

    [Range(1, 12, ErrorMessage = "top_k phải nằm trong khoảng từ 1 đến 12.")]
    [JsonPropertyName("top_k")]
    public int TopK { get; set; } = 4;

    [JsonPropertyName("history")]
    public List<ChatHistoryItemDto>? History { get; set; }

    [JsonPropertyName("course_context")]
    public CourseContextDto? CourseContext { get; set; }

    [JsonPropertyName("lesson_context")]
    public LessonContextDto? LessonContext { get; set; }
}

public class MentorSourceItemDto
{
    [JsonPropertyName("source_type")]
    public string SourceType { get; set; } = string.Empty;

    [JsonPropertyName("title")]
    public string Title { get; set; } = string.Empty;

    [JsonPropertyName("lesson_id")]
    public int? LessonId { get; set; }

    [JsonPropertyName("material_id")]
    public int? MaterialId { get; set; }

    [JsonPropertyName("page_number")]
    public int? PageNumber { get; set; }

    [JsonPropertyName("snippet")]
    public string Snippet { get; set; } = string.Empty;

    [JsonPropertyName("score")]
    public double Score { get; set; }
}

public class MentorChatResponseDto
{
    [JsonPropertyName("answer")]
    public string Answer { get; set; } = string.Empty;

    [JsonPropertyName("course_id")]
    public int CourseId { get; set; }

    [JsonPropertyName("sources")]
    public List<MentorSourceItemDto> Sources { get; set; } = new();
}

public class TranscriptIngestRequestDto
{
    [JsonPropertyName("course_id")]
    public int CourseId { get; set; }

    [JsonPropertyName("lesson_id")]
    public int LessonId { get; set; }

    [JsonPropertyName("lesson_title")]
    public string LessonTitle { get; set; } = string.Empty;

    [JsonPropertyName("transcript_text")]
    public string TranscriptText { get; set; } = string.Empty;
}

public class MentorIngestResponseDto
{
    [JsonPropertyName("course_id")]
    public int CourseId { get; set; }

    [JsonPropertyName("source_type")]
    public string SourceType { get; set; } = string.Empty;

    [JsonPropertyName("title")]
    public string Title { get; set; } = string.Empty;

    [JsonPropertyName("total_chunks")]
    public int TotalChunks { get; set; }

    [JsonPropertyName("message")]
    public string Message { get; set; } = string.Empty;
}

public class KnowledgeDeleteResponseDto
{
    [JsonPropertyName("course_id")]
    public int CourseId { get; set; }

    [JsonPropertyName("lesson_id")]
    public int? LessonId { get; set; }

    [JsonPropertyName("material_id")]
    public int? MaterialId { get; set; }

    [JsonPropertyName("source_type")]
    public string? SourceType { get; set; }

    [JsonPropertyName("deleted")]
    public bool Deleted { get; set; }

    [JsonPropertyName("message")]
    public string Message { get; set; } = string.Empty;
}

public class SyncCourseTranscriptsResultDto
{
    public int TotalLessonsProcessed { get; set; }
    public int TotalSuccess { get; set; }
    public int TotalSkipped { get; set; }
    public List<string> Messages { get; set; } = new();
}

public class CourseContextDto
{
    [JsonPropertyName("title")]
    public string? Title { get; set; }

    [JsonPropertyName("description")]
    public string? Description { get; set; }

    [JsonPropertyName("category_name")]
    public string? CategoryName { get; set; }

    [JsonPropertyName("instructor_name")]
    public string? InstructorName { get; set; }

    [JsonPropertyName("level")]
    public string? Level { get; set; }

    [JsonPropertyName("skill_tags")]
    public string? SkillTags { get; set; }

    [JsonPropertyName("prerequisite_course_title")]
    public string? PrerequisiteCourseTitle { get; set; }
}

public class LessonContextDto
{
    [JsonPropertyName("lesson_id")]
    public int? LessonId { get; set; }

    [JsonPropertyName("lesson_title")]
    public string? LessonTitle { get; set; }

    [JsonPropertyName("chapter_title")]
    public string? ChapterTitle { get; set; }

    [JsonPropertyName("lesson_order")]
    public int? LessonOrder { get; set; }

    [JsonPropertyName("lesson_type")]
    public string? LessonType { get; set; }

    [JsonPropertyName("description")]
    public string? Description { get; set; }
}


