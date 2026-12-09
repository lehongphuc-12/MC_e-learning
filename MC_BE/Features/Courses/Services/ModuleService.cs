using MC_BE.Core.Entities;
using MC_BE.Features.Courses.DTOs;
using MC_BE.Features.Courses.Services.Interfaces;
using MC_BE.Shared.Repositories.Interfaces;
using MC_BE.Shared.Services;
using MC_BE.Shared.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace MC_BE.Features.Courses.Services;

public class ModuleService : IModuleService
{
    private readonly IGenericRepository<Module> _moduleRepository;
    private readonly IGenericRepository<Course> _courseRepository;
    private readonly IGenericRepository<Lesson> _lessonRepository;
    private readonly IGenericRepository<CourseMaterial> _materialRepository;
    private readonly IUnitOfWork _unitOfWork;
    private readonly IR2StorageService _r2;
    private readonly ICacheService _cache;

    public ModuleService(
        IGenericRepository<Module> moduleRepository,
        IGenericRepository<Course> courseRepository,
        IGenericRepository<Lesson> lessonRepository,
        IGenericRepository<CourseMaterial> materialRepository,
        IUnitOfWork unitOfWork,
        IR2StorageService r2,
        ICacheService? cache = null)
    {
        _moduleRepository = moduleRepository;
        _courseRepository = courseRepository;
        _lessonRepository = lessonRepository;
        _materialRepository = materialRepository;
        _unitOfWork = unitOfWork;
        _r2 = r2;
        _cache = cache ?? NullCacheService.Instance;
    }

    private ModuleDto MapToDto(Module module)
    {
        var lessons = (module.Lessons ?? Enumerable.Empty<Lesson>())
            .OrderBy(l => l.OrderIndex)
            .Select(l => new LessonDto
            {
                LessonId = l.LessonId,
                CourseId = l.CourseId,
                ModuleId = l.ModuleId,
                Title = l.Title,
                Description = l.Description,
                LessonType = l.LessonType,
                OrderIndex = l.OrderIndex,
                DurationMinutes = l.DurationMinutes,
                IsPreview = l.IsPreview,
                Status = l.Status,
                CreatedAt = l.CreatedAt,
                VideoUrl = GetExternalVideoUrl(l.CourseMaterials),
                HasVideo = FindR2VideoObjectKey(l.CourseMaterials) is not null,
                RequiresPlaybackUrl = FindR2VideoObjectKey(l.CourseMaterials) is not null
            })
            .ToList();

        return new ModuleDto
        {
            ModuleId = module.ModuleId,
            CourseId = module.CourseId,
            Title = module.Title,
            Description = module.Description,
            OrderIndex = module.OrderIndex,
            CreatedAt = module.CreatedAt,
            UpdatedAt = module.UpdatedAt,
            LessonsCount = lessons.Count,
            TotalDurationMinutes = lessons.Sum(l => l.DurationMinutes),
            Lessons = lessons
        };
    }

    private string? GetExternalVideoUrl(IEnumerable<CourseMaterial> materials)
    {
        if (FindR2VideoObjectKey(materials) is not null)
            return null;

        var url = LessonVideoUrlResolver.Resolve(materials);
        return url is not null && _r2.ExtractKeyFromUrl(url) is null ? url : null;
    }

    private string? FindR2VideoObjectKey(IEnumerable<CourseMaterial> materials)
    {
        foreach (var material in materials.Where(item => item.MaterialType == MC_BE.Core.Enums.MaterialType.VIDEO))
        {
            if (!string.IsNullOrWhiteSpace(material.ObjectKey))
                return material.ObjectKey;

            if (!string.IsNullOrWhiteSpace(material.FileUrl))
            {
                var key = _r2.ExtractKeyFromUrl(material.FileUrl);
                if (!string.IsNullOrWhiteSpace(key))
                    return key;
            }
        }

        return null;
    }

    private ModuleDto MapProjectionToDto(ModuleProjection module)
    {
        var lessons = module.Lessons
            .OrderBy(l => l.OrderIndex)
            .Select(l =>
            {
                var r2Key = FindR2VideoObjectKey(l.Materials);
                return new LessonDto
                {
                    LessonId = l.LessonId,
                    CourseId = l.CourseId,
                    ModuleId = l.ModuleId,
                    Title = l.Title,
                    Description = l.Description,
                    LessonType = l.LessonType,
                    OrderIndex = l.OrderIndex,
                    DurationMinutes = l.DurationMinutes,
                    IsPreview = l.IsPreview,
                    Status = l.Status,
                    CreatedAt = l.CreatedAt,
                    VideoUrl = r2Key is not null ? null : GetExternalVideoUrl(l.Materials),
                    HasVideo = r2Key is not null,
                    RequiresPlaybackUrl = r2Key is not null
                };
            })
            .ToList();

        return new ModuleDto
        {
            ModuleId = module.ModuleId,
            CourseId = module.CourseId,
            Title = module.Title,
            Description = module.Description,
            OrderIndex = module.OrderIndex,
            CreatedAt = module.CreatedAt,
            UpdatedAt = module.UpdatedAt,
            LessonsCount = lessons.Count,
            TotalDurationMinutes = lessons.Sum(l => l.DurationMinutes),
            Lessons = lessons
        };
    }

    private static IQueryable<ModuleProjection> ProjectModules(IQueryable<Module> query)
    {
        return query
            .AsNoTracking()
            .Select(m => new ModuleProjection
            {
                ModuleId = m.ModuleId,
                CourseId = m.CourseId,
                Title = m.Title,
                Description = m.Description,
                OrderIndex = m.OrderIndex,
                CreatedAt = m.CreatedAt,
                UpdatedAt = m.UpdatedAt,
                Lessons = m.Lessons
                    .OrderBy(l => l.OrderIndex)
                    .Select(l => new LessonProjection
                    {
                        LessonId = l.LessonId,
                        CourseId = l.CourseId,
                        ModuleId = l.ModuleId,
                        Title = l.Title,
                        Description = l.Description,
                        LessonType = l.LessonType,
                        OrderIndex = l.OrderIndex,
                        DurationMinutes = l.DurationMinutes,
                        IsPreview = l.IsPreview,
                        Status = l.Status,
                        CreatedAt = l.CreatedAt,
                        Materials = l.CourseMaterials
                            .Select(cm => new CourseMaterial
                            {
                                MaterialType = cm.MaterialType,
                                FileUrl = cm.FileUrl,
                                ObjectKey = cm.ObjectKey
                            })
                            .ToList()
                    })
                    .ToList()
            });
    }

    public Task<List<ModuleDto>> GetModulesByCourseIdAsync(int courseId)
    {
        return _cache.GetOrCreateAsync(
            CacheKeys.ModulesByCourse(courseId),
            async () =>
            {
                var modules = await ProjectModules(
                        _moduleRepository.GetQueryable()
                            .Where(m => m.CourseId == courseId)
                            .OrderBy(m => m.OrderIndex))
                    .ToListAsync();

                return modules.Select(MapProjectionToDto).ToList();
            },
            CacheKeys.ShortTtl);
    }

    public Task<ModuleDto?> GetModuleByIdAsync(int moduleId)
    {
        return _cache.GetOrCreateAsync(
            CacheKeys.ModuleById(moduleId),
            async () =>
            {
                var module = await ProjectModules(
                        _moduleRepository.GetQueryable()
                            .Where(m => m.ModuleId == moduleId))
                    .FirstOrDefaultAsync();

                return module is null ? null : MapProjectionToDto(module);
            },
            CacheKeys.ShortTtl);
    }

    private void InvalidateModuleCache(int courseId, int? moduleId = null)
    {
        _cache.Remove(CacheKeys.ModulesByCourse(courseId));
        if (moduleId.HasValue)
        {
            _cache.Remove(CacheKeys.ModuleById(moduleId.Value));
        }
    }

    public async Task<ModuleDto?> CreateModuleAsync(int courseId, int instructorId, CreateModuleRequest request)
    {
        var course = await _courseRepository.FirstOrDefaultAsync(c => c.CourseId == courseId);
        if (course == null || course.InstructorId != instructorId) return null;

        var module = new Module
        {
            CourseId = courseId,
            Title = request.Title.Trim(),
            Description = request.Description?.Trim(),
            OrderIndex = request.OrderIndex,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        await _moduleRepository.AddAsync(module);
        await _unitOfWork.SaveChangesAsync();
        InvalidateModuleCache(courseId, module.ModuleId);

        return MapToDto(module);
    }

    public async Task<ModuleDto?> UpdateModuleAsync(int moduleId, int instructorId, UpdateModuleRequest request)
    {
        var module = await _moduleRepository.GetQueryable()
            .Include(m => m.Course)
            .FirstOrDefaultAsync(m => m.ModuleId == moduleId);

        if (module == null || module.Course == null || module.Course.InstructorId != instructorId) return null;

        module.Title = request.Title.Trim();
        module.Description = request.Description?.Trim();
        module.OrderIndex = request.OrderIndex;
        module.UpdatedAt = DateTime.UtcNow;

        _moduleRepository.Update(module);
        await _unitOfWork.SaveChangesAsync();
        InvalidateModuleCache(module.CourseId, module.ModuleId);

        return await GetModuleByIdAsync(moduleId);
    }

    public async Task<bool> DeleteModuleAsync(int moduleId, int instructorId)
    {
        var module = await _moduleRepository.GetQueryable()
            .Include(m => m.Course)
            .Include(m => m.Lessons)
            .FirstOrDefaultAsync(m => m.ModuleId == moduleId);

        if (module == null || module.Course == null || module.Course.InstructorId != instructorId) return false;

        // Cascade delete all lessons belonging to this module
        if (module.Lessons != null && module.Lessons.Any())
        {
            _lessonRepository.RemoveRange(module.Lessons);
        }

        _moduleRepository.Remove(module);
        await _unitOfWork.SaveChangesAsync();
        InvalidateModuleCache(module.CourseId, module.ModuleId);
        return true;
    }

    public async Task<List<ModuleDto>> CreateModulesBulkAsync(int courseId, int instructorId, List<BulkImportModuleItemRequest> requests)
    {
        var course = await _courseRepository.FirstOrDefaultAsync(c => c.CourseId == courseId);
        if (course == null || course.InstructorId != instructorId) return new List<ModuleDto>();

        var createdModules = new List<Module>();

        foreach (var modReq in requests)
        {
            var module = new Module
            {
                CourseId = courseId,
                Title = modReq.EffectiveTitle.Trim(),
                Description = modReq.EffectiveDescription?.Trim(),
                OrderIndex = modReq.EffectiveOrderIndex,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            await _moduleRepository.AddAsync(module);
            await _unitOfWork.SaveChangesAsync();

            if (modReq.Lessons != null && modReq.Lessons.Any())
            {
                foreach (var lesReq in modReq.Lessons)
                {
                    var lesson = new Lesson
                    {
                        CourseId = courseId,
                        ModuleId = module.ModuleId,
                        Title = lesReq.Title.Trim(),
                        Description = lesReq.Description?.Trim(),
                        LessonType = lesReq.LessonType ?? Core.Enums.LessonType.VIDEO,
                        OrderIndex = lesReq.OrderIndex,
                        DurationMinutes = lesReq.DurationMinutes,
                        IsPreview = lesReq.IsPreview,
                        Status = lesReq.Status,
                        CreatedAt = DateTime.UtcNow
                    };

                    await _lessonRepository.AddAsync(lesson);
                    await _unitOfWork.SaveChangesAsync();

                    if (!string.IsNullOrWhiteSpace(lesReq.VideoUrl))
                    {
                        var normalizedUrl = LessonVideoUrlResolver.NormalizeStoredUrl(lesReq.VideoUrl);
                        var objectKey = _r2.ExtractKeyFromUrl(normalizedUrl);
                        var material = new CourseMaterial
                        {
                            CourseId = courseId,
                            LessonId = lesson.LessonId,
                            UploaderId = instructorId,
                            Title = $"{lesReq.Title.Trim()} - Video",
                            MaterialType = Core.Enums.MaterialType.VIDEO,
                            FileUrl = objectKey is null ? normalizedUrl : string.Empty,
                            ObjectKey = objectKey,
                            CreatedAt = DateTime.UtcNow
                        };
                        await _materialRepository.AddAsync(material);
                    }
                }
                await _unitOfWork.SaveChangesAsync();
            }

            createdModules.Add(module);
        }

        InvalidateModuleCache(courseId);
        return await GetModulesByCourseIdAsync(courseId);
    }

    private sealed class ModuleProjection
    {
        public int ModuleId { get; init; }
        public int CourseId { get; init; }
        public string Title { get; init; } = string.Empty;
        public string? Description { get; init; }
        public int OrderIndex { get; init; }
        public DateTime CreatedAt { get; init; }
        public DateTime UpdatedAt { get; init; }
        public List<LessonProjection> Lessons { get; init; } = new();
    }

    private sealed class LessonProjection
    {
        public int LessonId { get; init; }
        public int CourseId { get; init; }
        public int? ModuleId { get; init; }
        public string Title { get; init; } = string.Empty;
        public string? Description { get; init; }
        public Core.Enums.LessonType? LessonType { get; init; }
        public int OrderIndex { get; init; }
        public int DurationMinutes { get; init; }
        public bool IsPreview { get; init; }
        public Core.Enums.LessonStatus Status { get; init; }
        public DateTime CreatedAt { get; init; }
        public List<CourseMaterial> Materials { get; init; } = new();
    }
}

