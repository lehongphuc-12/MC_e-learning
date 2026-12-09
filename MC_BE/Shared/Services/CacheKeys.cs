using System;

namespace MC_BE.Shared.Services;

/// <summary>
/// Tập trung quản lý các khóa cache và thời gian sống (TTL) mặc định
/// để các service tái sử dụng và xóa cache (invalidation) nhất quán.
/// </summary>
public static class CacheKeys
{
    // Categories
    public const string CategoriesPrefix = "categories:";
    public const string CategoriesActiveAll = "categories:active:all";
    public static string CategoryById(int categoryId) => $"categories:item:{categoryId}";

    // Course Catalog
    public const string CourseCatalogPrefix = "courses:catalog:";
    public const string CourseCatalogPublished = "courses:catalog:published";
    public static string CourseCatalogById(int courseId) => $"courses:catalog:item:{courseId}";

    // Modules & Lessons outline
    public const string ModulesPrefix = "modules:";
    public static string ModulesByCourse(int courseId) => $"modules:course:{courseId}";
    public static string ModuleById(int moduleId) => $"modules:item:{moduleId}";

    // TTL khuyến nghị cho Supabase Free + VPS 4GB
    public static readonly TimeSpan ShortTtl = TimeSpan.FromMinutes(2);
    public static readonly TimeSpan MediumTtl = TimeSpan.FromMinutes(5);
    public static readonly TimeSpan LongTtl = TimeSpan.FromMinutes(10);
}
