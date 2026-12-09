using System;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using MC_BE.Shared.Data;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace MC_BE.Features.Admin.Middleware;

public class TrafficTrackingMiddleware
{
    private readonly RequestDelegate _next;

    private static readonly string[] IgnoredPrefixes =
    {
        "/swagger",
        "/health",
        "/hubs/",
        "/favicon.ico",
        "/api/notifications",
        "/api/admin/system-monitoring",
        "/api/admin/logs",
        "/api/chat"
    };

    private static readonly string[] StaticExtensions =
    {
        ".js", ".css", ".png", ".jpg", ".jpeg", ".gif", ".svg",
        ".woff", ".woff2", ".ttf", ".ico", ".map", ".webp"
    };

    public TrafficTrackingMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public async Task InvokeAsync(HttpContext context, SmartMcDbContext dbContext, IMemoryCache cache)
    {
        if (ShouldTrack(context.Request))
        {
            await TrackVisitAsync(context, dbContext, cache);
        }

        await _next(context);
    }

    private static bool ShouldTrack(HttpRequest request)
    {
        if (!HttpMethods.IsGet(request.Method))
            return false;

        var path = request.Path.Value ?? string.Empty;
        if (string.IsNullOrEmpty(path))
            return false;

        foreach (var prefix in IgnoredPrefixes)
        {
            if (path.StartsWith(prefix, StringComparison.OrdinalIgnoreCase))
                return false;
        }

        foreach (var ext in StaticExtensions)
        {
            if (path.EndsWith(ext, StringComparison.OrdinalIgnoreCase))
                return false;
        }

        return true;
    }

    private static async Task TrackVisitAsync(HttpContext context, SmartMcDbContext dbContext, IMemoryCache cache)
    {
        try
        {
            var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(7));
            var userId = context.User?.FindFirstValue(ClaimTypes.NameIdentifier);
            var ip = context.Request.Headers["X-Forwarded-For"].FirstOrDefault()?.Split(',')[0].Trim()
                     ?? context.Connection.RemoteIpAddress?.ToString()
                     ?? "unknown";
            var visitorKey = !string.IsNullOrWhiteSpace(userId) ? $"u:{userId}" : $"ip:{ip}";

            var visitCacheKey = $"traffic:visit:{today:yyyy-MM-dd}:{visitorKey}";
            if (cache.TryGetValue(visitCacheKey, out _))
                return;

            cache.Set(visitCacheKey, true, TimeSpan.FromMinutes(20));

            var uniqueCacheKey = $"traffic:unique:{today:yyyy-MM-dd}:{visitorKey}";
            var uniqueIncrement = 0;
            if (!cache.TryGetValue(uniqueCacheKey, out _))
            {
                cache.Set(uniqueCacheKey, true, TimeSpan.FromHours(24));
                uniqueIncrement = 1;
            }

            await dbContext.Database.ExecuteSqlRawAsync(
                @"INSERT INTO daily_traffic_stats (""Date"", ""VisitCount"", ""UniqueVisitors"")
                  VALUES ({0}, 1, {1})
                  ON CONFLICT (""Date"")
                  DO UPDATE SET
                    ""VisitCount"" = daily_traffic_stats.""VisitCount"" + 1,
                    ""UniqueVisitors"" = daily_traffic_stats.""UniqueVisitors"" + {1};",
                today,
                uniqueIncrement);
        }
        catch
        {
            // Never let traffic tracking failures interrupt user requests
        }
    }
}
