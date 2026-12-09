
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using MC_BE.Core.Enums;
using MC_BE.Features.Admin.DTOs;
using MC_BE.Features.Admin.Services.Interfaces;
using MC_BE.Shared.Data;
using Microsoft.EntityFrameworkCore;

namespace MC_BE.Features.Admin.Services;

public class AdminStatsService : IAdminStatsService
{
    private readonly SmartMcDbContext _context;

    // In-memory cache for settings during app runtime
    private static PlatformSettingsDto _settings = new PlatformSettingsDto();
    public static PlatformSettingsDto CurrentSettings => _settings;

    public AdminStatsService(SmartMcDbContext context)
    {
        _context = context;
    }

    public async Task<AdminStatsDto> GetDashboardStatsAsync(DateOnly? trafficEndDate = null)
    {
        var totalUsers = await _context.Users.CountAsync();

        var roles = await _context.Roles.AsNoTracking().ToListAsync();

        var instructorRoleIds = roles
            .Where(r =>
                r.RoleName.Contains("Instructor", StringComparison.OrdinalIgnoreCase) ||
                r.RoleName.Contains("Giảng viên", StringComparison.OrdinalIgnoreCase))
            .Select(r => r.RoleId)
            .ToList();

        var adminRoleIds = roles
            .Where(r =>
                r.RoleName.Contains("Admin", StringComparison.OrdinalIgnoreCase))
            .Select(r => r.RoleId)
            .ToList();

        var studentCount = await _context.Users
            .CountAsync(u =>
                !instructorRoleIds.Contains(u.RoleId) &&
                !adminRoleIds.Contains(u.RoleId));

        var instructorCount = await _context.Users
            .CountAsync(u => instructorRoleIds.Contains(u.RoleId));

        var totalCourses = await _context.Courses.CountAsync();

        var pendingCourseApprovals = await _context.Courses
            .CountAsync(c => c.Status == CourseStatus.PENDING_APPROVAL);

        var successfulPayments = await _context.Payments
            .Where(p => p.Status == "SUCCESS")
            .ToListAsync();

        decimal totalRevenue = successfulPayments.Sum(p => p.Amount);

        var monthStart = new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1, 0, 0, 0, DateTimeKind.Utc);
        var previousStart = monthStart.AddMonths(-1);
        var currentRevenue = successfulPayments.Where(p => p.CreatedAt >= monthStart).Sum(p => p.Amount);
        var previousRevenue = successfulPayments.Where(p => p.CreatedAt >= previousStart && p.CreatedAt < monthStart).Sum(p => p.Amount);
        double Growth(decimal current, decimal previous) => previous == 0 ? 0 : (double)((current - previous) / previous * 100);
        var currentUsers = await _context.Users.CountAsync(u => u.CreatedAt >= monthStart);
        var previousUsers = await _context.Users.CountAsync(u => u.CreatedAt >= previousStart && u.CreatedAt < monthStart);
        var currentCourses = await _context.Courses.CountAsync(c => c.CreatedAt >= monthStart);
        var previousCourses = await _context.Courses.CountAsync(c => c.CreatedAt >= previousStart && c.CreatedAt < monthStart);

        // Phân bổ khóa học theo danh mục
        var coursesWithCategory = await _context.Courses
            .AsNoTracking()
            .Select(c => new
            {
                CategoryId = c.CategoryId ?? 0,
                CategoryName = c.Category != null ? c.Category.CategoryName : "Chưa phân loại"
            })
            .ToListAsync();

        var coursesByCategory = coursesWithCategory
            .GroupBy(x => new { x.CategoryId, x.CategoryName })
            .Select(g => new CourseCategoryStatDto
            {
                CategoryId = g.Key.CategoryId,
                CategoryName = g.Key.CategoryName,
                CourseCount = g.Count()
            })
            .OrderByDescending(x => x.CourseCount)
            .ThenBy(x => x.CategoryName)
            .ToList();

        // Top 5 khóa học theo lượt đăng ký & doanh thu
        var courseSummaries = await _context.Courses
            .AsNoTracking()
            .Select(c => new
            {
                c.CourseId,
                c.Title,
                InstructorName = c.Instructor != null ? c.Instructor.FullName : "Giảng viên"
            })
            .ToListAsync();

        var enrollmentCountsByCourse = await _context.Enrollments
            .AsNoTracking()
            .Where(e => e.EnrolledAt.HasValue || e.Status == "ACTIVE" || e.Status == "COMPLETED")
            .GroupBy(e => e.CourseId)
            .Select(g => new { CourseId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.CourseId, x => x.Count);

        var revenueByCourse = await _context.PaymentItems
            .AsNoTracking()
            .Where(pi => pi.Payment.Status == "SUCCESS")
            .GroupBy(pi => pi.CourseId)
            .Select(g => new { CourseId = g.Key, Revenue = g.Sum(pi => pi.Amount) })
            .ToDictionaryAsync(x => x.CourseId, x => x.Revenue);

        var topCourses = courseSummaries
            .Select(c => new TopCourseStatDto
            {
                CourseId = c.CourseId,
                Title = c.Title,
                InstructorName = c.InstructorName,
                EnrollmentCount = enrollmentCountsByCourse.GetValueOrDefault(c.CourseId, 0),
                Revenue = revenueByCourse.GetValueOrDefault(c.CourseId, 0m)
            })
            .OrderByDescending(c => c.EnrollmentCount)
            .ThenByDescending(c => c.Revenue)
            .ThenBy(c => c.CourseId)
            .Take(5)
            .ToList();

        // Xu hướng 7 ngày gần nhất cho sparkline KPI
        var todayUtc = DateTime.UtcNow.Date;
        var sevenDaysStart = todayUtc.AddDays(-6);

        var recentEnrollmentDates = await _context.Enrollments
            .AsNoTracking()
            .Where(e => e.CreatedAt >= sevenDaysStart)
            .Select(e => e.CreatedAt)
            .ToListAsync();

        var revenue7Days = new List<decimal>(7);
        var enrollments7Days = new List<int>(7);

        for (int offset = 0; offset < 7; offset++)
        {
            var day = sevenDaysStart.AddDays(offset);
            var nextDay = day.AddDays(1);

            revenue7Days.Add(
                successfulPayments
                    .Where(p => p.CreatedAt >= day && p.CreatedAt < nextDay)
                    .Sum(p => p.Amount));

            enrollments7Days.Add(
                recentEnrollmentDates.Count(dt => dt >= day && dt < nextDay));
        }

        // Thống kê lượng truy cập nền tảng (theo tuần Thứ 2 -> Chủ Nhật & tổng toàn thời gian)
        var todayDate = DateOnly.FromDateTime(DateTime.UtcNow);
        var daysSinceMonday = ((int)todayDate.DayOfWeek + 6) % 7;
        var currentWeekSunday = todayDate.AddDays(6 - daysSinceMonday);
        var trafficEnd = trafficEndDate ?? currentWeekSunday;
        var trafficStartDate = trafficEnd.AddDays(-6);

        var totalVisits = await _context.DailyTrafficStats
            .AsNoTracking()
            .SumAsync(t => (int?)t.VisitCount) ?? 0;

        var todayVisits = await _context.DailyTrafficStats
            .AsNoTracking()
            .Where(t => t.Date == todayDate)
            .Select(t => (int?)t.VisitCount)
            .FirstOrDefaultAsync() ?? 0;

        var recentTrafficRows = await _context.DailyTrafficStats
            .AsNoTracking()
            .Where(t => t.Date >= trafficStartDate && t.Date <= trafficEnd)
            .ToDictionaryAsync(t => t.Date, t => t.VisitCount);

        var dailyTraffic = new List<DailyTrafficPointDto>(7);

        for (int offset = 0; offset < 7; offset++)
        {
            var d = trafficStartDate.AddDays(offset);
            dailyTraffic.Add(new DailyTrafficPointDto
            {
                Date = d.ToString("dd/MM"),
                FullDate = d.ToString("dd/MM/yyyy"),
                Visits = recentTrafficRows.GetValueOrDefault(d, 0)
            });
        }

        return new AdminStatsDto
        {
            TotalRevenue = totalRevenue,
            RevenueGrowth = Growth(currentRevenue, previousRevenue),
            TotalUsers = totalUsers,
            UsersGrowth = Growth(currentUsers, previousUsers),
            ActiveStudents = studentCount,
            TotalInstructors = instructorCount,
            TotalCourses = totalCourses,
            CoursesGrowth = Growth(currentCourses, previousCourses),
            PendingCourseApprovals = pendingCourseApprovals,
            PendingPayoutsCount = 0,
            PendingPayoutsAmount = 0,
            CoursesByCategory = coursesByCategory,
            TopCourses = topCourses,
            KpiTrends = new KpiTrendsDto
            {
                Revenue7Days = revenue7Days,
                Enrollments7Days = enrollments7Days
            },
            TrafficStats = new TrafficStatsDto
            {
                TotalVisits = totalVisits,
                TodayVisits = todayVisits,
                DailyTraffic = dailyTraffic
            }
        };
    }

    public async Task<List<RevenueDataPointDto>> GetRevenueChartAsync(int? year = null)
    {
        var result = new List<RevenueDataPointDto>();
        var now = DateTime.UtcNow;

        // Có chọn năm: lấy đủ 12 tháng.
        // Không chọn năm: lấy 6 tháng gần nhất.
        int totalMonths = year.HasValue ? 12 : 6;

        for (int i = 0; i < totalMonths; i++)
        {
            var targetMonthDate = year.HasValue
                ? new DateTime(
                    year.Value,
                    i + 1,
                    1,
                    0,
                    0,
                    0,
                    DateTimeKind.Utc)
                : now.AddMonths(i - 5);

            // Đổi tên để không trùng với tham số year.
            int targetYear = targetMonthDate.Year;
            int targetMonth = targetMonthDate.Month;

            string monthLabel = $"T{targetMonth}/{targetYear}";

            // Lấy doanh thu thanh toán thành công trong tháng.
            var monthlyPayments = await _context.Payments
                .AsNoTracking()
                .Where(p =>
                    (p.Status == "SUCCESS") &&
                    p.CreatedAt.Year == targetYear &&
                    p.CreatedAt.Month == targetMonth)
                .ToListAsync();

            decimal monthRevenue = monthlyPayments.Sum(p => p.Amount);

            // Đếm lượt đăng ký khóa học trong tháng.
            int enrollmentsCount = await _context.Enrollments
                .AsNoTracking()
                .CountAsync(e =>
                    e.CreatedAt.Year == targetYear &&
                    e.CreatedAt.Month == targetMonth);

            result.Add(new RevenueDataPointDto
            {
                Month = monthLabel,
                Revenue = monthRevenue,
                Enrollments = enrollmentsCount
            });
        }

        return result;
    }

    public async Task<List<SystemLogDto>> GetSystemLogsAsync()
    {
        return await _context.AdminActivityLogs.AsNoTracking()
            .OrderByDescending(x => x.OccurredAt).ThenByDescending(x => x.Id).Take(10)
            .Select(x => new SystemLogDto
            {
                Id = x.Id.ToString(), Timestamp = x.OccurredAt.ToString("yyyy-MM-dd HH:mm:ss"),
                Action = x.Action, PerformedBy = x.ActorName, Details = x.Summary,
                Type = x.Result == "SUCCESS" ? "success" : "info"
            }).ToListAsync();
    }

    public Task<PlatformSettingsDto> GetPlatformSettingsAsync()
    {
        return Task.FromResult(_settings);
    }

    public Task<bool> UpdatePlatformSettingsAsync(PlatformSettingsDto settings)
    {
        _settings = settings;
        return Task.FromResult(true);
    }
}
