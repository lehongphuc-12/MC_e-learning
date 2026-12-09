using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using MC_BE.Shared.Services;
using Microsoft.Extensions.Caching.Memory;
using Xunit;

namespace MC_BE.Tests.Shared;

public class MemoryCacheServiceTests
{
    [Fact]
    public async Task GetOrCreateAsync_CachesResult_AndAvoidsStampede()
    {
        using var memoryCache = new MemoryCache(new MemoryCacheOptions());
        var cacheService = new MemoryCacheService(memoryCache);
        int factoryCalls = 0;

        var tasks = Enumerable.Range(0, 10)
            .Select(_ => cacheService.GetOrCreateAsync(
                "test:stampede",
                async () =>
                {
                    Interlocked.Increment(ref factoryCalls);
                    await Task.Delay(30);
                    return "cached-value";
                },
                TimeSpan.FromMinutes(1)))
            .ToArray();

        var results = await Task.WhenAll(tasks);

        Assert.All(results, r => Assert.Equal("cached-value", r));
        Assert.Equal(1, factoryCalls);
    }

    [Fact]
    public async Task GetOrCreateAsync_DoesNotCacheNullValues()
    {
        using var memoryCache = new MemoryCache(new MemoryCacheOptions());
        var cacheService = new MemoryCacheService(memoryCache);
        int factoryCalls = 0;

        var first = await cacheService.GetOrCreateAsync<string?>(
            "test:null",
            () =>
            {
                factoryCalls++;
                return Task.FromResult<string?>(null);
            },
            TimeSpan.FromMinutes(1));

        var second = await cacheService.GetOrCreateAsync<string?>(
            "test:null",
            () =>
            {
                factoryCalls++;
                return Task.FromResult<string?>("now-present");
            },
            TimeSpan.FromMinutes(1));

        Assert.Null(first);
        Assert.Equal("now-present", second);
        Assert.Equal(2, factoryCalls);
    }

    [Fact]
    public void RemoveByPrefix_RemovesOnlyMatchingKeys()
    {
        using var memoryCache = new MemoryCache(new MemoryCacheOptions());
        var cacheService = new MemoryCacheService(memoryCache);

        cacheService.Set("categories:active:all", "all", TimeSpan.FromMinutes(5));
        cacheService.Set("categories:item:1", "one", TimeSpan.FromMinutes(5));
        cacheService.Set("modules:course:1", "mods", TimeSpan.FromMinutes(5));

        cacheService.RemoveByPrefix("categories:");

        Assert.False(cacheService.TryGetValue<string>("categories:active:all", out _));
        Assert.False(cacheService.TryGetValue<string>("categories:item:1", out _));
        Assert.True(cacheService.TryGetValue<string>("modules:course:1", out var mods));
        Assert.Equal("mods", mods);
    }
}
