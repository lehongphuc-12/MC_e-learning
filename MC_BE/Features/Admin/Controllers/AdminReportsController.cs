using MC_BE.Core.DTOs;
using MC_BE.Shared.Data;
using MC_BE.Features.Admin.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace MC_BE.Features.Admin.Controllers;

[ApiController, Route("api/admin/reports"), Authorize(Roles = "Admin")]
public sealed class AdminReportsController(SmartMcDbContext db, AdminActivityLogger logger) : ControllerBase
{
    private IActionResult Result(object data) => Ok(ApiResponse<object>.SuccessResponse(data));
    private IActionResult Invalid(string message) => BadRequest(ApiResponse<object>.FailureResponse(message));
    private IQueryable<MC_BE.Core.Entities.User> Eligible() => db.Users.Where(u => u.Status == "ACTIVE" && u.Role.RoleName.ToLower() == "instructor");

    [HttpGet("options")]
    public async Task<IActionResult> Options() => Result(new {
        courses = await db.Courses.AsNoTracking().OrderBy(c => c.Title).Select(c => new { id = c.CourseId, name = c.Title, c.InstructorId, instructor = c.Instructor.FullName }).ToListAsync(),
        instructors = await Eligible().OrderBy(u => u.FullName).Select(u => new { id = u.UserId, name = u.FullName }).ToListAsync(),
        learners = await db.Enrollments.Select(e => new { id = e.LearnerId, name = e.Learner.FullName }).Distinct().OrderBy(u => u.name).ToListAsync()
    });

    public record Assignment(int InstructorId);
    [HttpPut("courses/{id:int}/instructor")]
    public async Task<IActionResult> Assign(int id, Assignment input)
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var adminId)) return Unauthorized();
        var course = await db.Courses.FindAsync(id);
        if (course == null) return NotFound(ApiResponse<object>.FailureResponse("Không tìm thấy khóa học."));
        var instructor = await Eligible().FirstOrDefaultAsync(u => u.UserId == input.InstructorId);
        if (instructor == null) return Invalid("Giảng viên không hợp lệ hoặc không hoạt động.");
        if (await db.CourseDeletionRequests.AnyAsync(r => r.CourseId == id && r.Status == "PENDING"))
            return Invalid("Khóa học đang có yêu cầu xóa chờ xử lý.");
        var old = course.InstructorId;
        if (old != input.InstructorId) {
            course.InstructorId = input.InstructorId;
            course.UpdatedAt = DateTime.UtcNow;
            await db.SaveChangesAsync();
            await logger.RecordAsync(adminId, "COURSE_INSTRUCTOR_ASSIGNED", "COURSE", id.ToString(), $"Đổi giảng viên từ #{old} sang #{input.InstructorId}.", HttpContext.TraceIdentifier, input.InstructorId);
        }
        return Result(new { course.CourseId, course.InstructorId, instructor = instructor.FullName });
    }

    [HttpGet("{kind}")]
    public async Task<IActionResult> Generate(string kind, DateTime? from, DateTime? to, int? courseId, int? learnerId)
    {
        var start = from.HasValue ? DateTime.SpecifyKind(from.Value.Date, DateTimeKind.Utc) : DateTime.UtcNow.Date.AddMonths(-1);
        var end = to.HasValue ? DateTime.SpecifyKind(to.Value.Date, DateTimeKind.Utc) : DateTime.UtcNow.Date;
        if (end < start || end.Year >= 9999 || (end-start).TotalDays > 3660) return Invalid("Khoảng thời gian không hợp lệ.");
        end = end.AddDays(1);
        var payments = db.Payments.AsNoTracking().Where(p => p.CreatedAt >= start && p.CreatedAt < end && (!courseId.HasValue || p.Items.Any(i => i.CourseId == courseId.Value)));
        var enrollments = db.Enrollments.AsNoTracking().Where(e => e.EnrolledAt.HasValue && e.EnrolledAt.Value >= start && e.EnrolledAt.Value < end && (!courseId.HasValue || e.CourseId == courseId.Value));
        if (kind == "revenue") {
            var rows = await payments.OrderByDescending(p => p.CreatedAt).Select(p => new { p.PaymentId, p.CreatedAt, learner = p.Learner.FullName, p.Status, amount = courseId.HasValue ? p.Items.Where(i => i.CourseId == courseId.Value).Sum(i => i.Amount) : p.Amount }).ToListAsync();
            return Result(new { rows, metrics = new { revenue = rows.Where(p => p.Status == "SUCCESS").Sum(p => p.amount), successful = rows.Count(p => p.Status == "SUCCESS"), pending = rows.Count(p => p.Status == "PENDING"), failed = rows.Count(p => p.Status == "FAILED"), cancelled = rows.Count(p => p.Status == "CANCELLED"), expired = rows.Count(p => p.Status == "EXPIRED"), refunded = rows.Count(p => p.Status == "REFUNDED") } });
        }
        if (kind == "courses") {
            var courses = await db.Courses.AsNoTracking().Where(c => !courseId.HasValue || c.CourseId == courseId.Value).Select(c => new { c.CourseId, c.Title, c.Status, instructor = c.Instructor.FullName }).ToListAsync();
            var counts = await enrollments.GroupBy(e => e.CourseId).Select(g => new { id = g.Key, count = g.Count(), completed = g.Count(e => e.CompletionPercentage >= 100) }).ToListAsync();
            var income = await db.PaymentItems.AsNoTracking().Where(i => i.Payment.Status == "SUCCESS" && i.Payment.CreatedAt >= start && i.Payment.CreatedAt < end).GroupBy(i => i.CourseId).Select(g => new { id = g.Key, amount = g.Sum(i => i.Amount) }).ToListAsync();
            var rows = courses.Select(c => { var n = counts.FirstOrDefault(x => x.id == c.CourseId); return new { c.CourseId, c.Title, status = c.Status.ToString(), c.instructor, enrollments = n?.count ?? 0, completed = n?.completed ?? 0, completionRate = n == null ? 0m : 100m*n.completed/n.count, revenue = income.FirstOrDefault(x => x.id == c.CourseId)?.amount ?? 0m }; }).ToList();
            return Result(new { rows, metrics = new { courses = rows.Count, enrollments = rows.Sum(r => r.enrollments), completed = rows.Sum(r => r.completed), revenue = rows.Sum(r => r.revenue) } });
        }
        if (kind == "learners") {
            var rows = await enrollments.Where(e => !learnerId.HasValue || e.LearnerId == learnerId.Value).OrderByDescending(e => e.EnrolledAt).Select(e => new { e.EnrollmentId, learner = e.Learner.FullName, course = e.Course.Title, e.EnrolledAt, e.Status, progress = e.CompletionPercentage, completedLessons = e.LessonProgresses.Count(l => l.IsCompleted) }).ToListAsync();
            return Result(new { rows, metrics = new { enrollments = rows.Count, completed = rows.Count(r => r.progress >= 100), averageProgress = rows.Count == 0 ? 0m : rows.Average(r => r.progress) } });
        }
        return Invalid("Loại báo cáo không hợp lệ.");
    }
}
