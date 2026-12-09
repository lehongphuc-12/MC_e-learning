using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using MC_BE.Core.DTOs;
using MC_BE.Core.Enums;
using MC_BE.Shared.Data;
using MC_BE.Shared.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace MC_BE.Shared.Services;

public class CourseCatalogService : ICourseCatalogService
{
    private readonly SmartMcDbContext _context;
    private readonly ICacheService _cache;

    public CourseCatalogService(SmartMcDbContext context, ICacheService? cache = null)
    {
        _context = context;
        _cache = cache ?? NullCacheService.Instance;
    }

    public async Task<IEnumerable<CoursePaymentDto>> GetPublishedCoursesAsync()
    {
        return await _cache.GetOrCreateAsync(
            CacheKeys.CourseCatalogPublished,
            async () => await _context.Courses
                .AsNoTracking()
                .Where(c => c.Status == CourseStatus.PUBLISHED)
                .Select(c => new CoursePaymentDto
                {
                    CourseId = c.CourseId,
                    Title = c.Title,
                    Description = c.Description,
                    ThumbnailUrl = c.ThumbnailUrl,
                    Price = c.Price,
                    IsFree = c.IsFree,
                    Status = c.Status.ToString()
                })
                .ToListAsync(),
            CacheKeys.ShortTtl);
    }

    public async Task<CoursePaymentDto?> GetCourseByIdAsync(int courseId)
    {
        if (courseId <= 0) return null;

        return await _cache.GetOrCreateAsync(
            CacheKeys.CourseCatalogById(courseId),
            async () => await _context.Courses
                .AsNoTracking()
                .Where(c => c.CourseId == courseId)
                .Select(course => new CoursePaymentDto
                {
                    CourseId = course.CourseId,
                    Title = course.Title,
                    Description = course.Description,
                    ThumbnailUrl = course.ThumbnailUrl,
                    Price = course.Price,
                    IsFree = course.IsFree,
                    Status = course.Status.ToString()
                })
                .FirstOrDefaultAsync(),
            CacheKeys.ShortTtl);
    }
}
