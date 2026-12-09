using System;
using System.Collections.Concurrent;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using MC_BE.Shared.Services.Interfaces;
using Microsoft.Extensions.Caching.Memory;

namespace MC_BE.Shared.Services;

/// <summary>
/// Triển khai <see cref="ICacheService"/> dựa trên <see cref="IMemoryCache"/>:
/// - Hỗ trợ chống cache stampede theo từng key (chỉ 1 truy vấn DB chạy khi cache hết hạn).
/// - Hỗ trợ xóa hàng loạt theo tiền tố (RemoveByPrefix).
/// - Tự dọn danh sách key khi entry bị hết hạn/evict để không rò rỉ RAM.
/// </summary>
public sealed class MemoryCacheService : ICacheService
{
    private static readonly TimeSpan DefaultAbsoluteExpiration = TimeSpan.FromMinutes(3);

    private readonly IMemoryCache _memoryCache;
    private readonly ConcurrentDictionary<string, byte> _keys = new(StringComparer.Ordinal);
    private readonly ConcurrentDictionary<string, SemaphoreSlim> _locks = new(StringComparer.Ordinal);

    public MemoryCacheService(IMemoryCache memoryCache)
    {
        _memoryCache = memoryCache;
    }

    public async Task<T> GetOrCreateAsync<T>(
        string key,
        Func<Task<T>> factory,
        TimeSpan? absoluteExpiration = null,
        TimeSpan? slidingExpiration = null,
        CancellationToken cancellationToken = default)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(key);
        ArgumentNullException.ThrowIfNull(factory);

        if (_memoryCache.TryGetValue(key, out T? cachedValue))
        {
            return cachedValue!;
        }

        var keyLock = _locks.GetOrAdd(key, _ => new SemaphoreSlim(1, 1));
        await keyLock.WaitAsync(cancellationToken);
        try
        {
            if (_memoryCache.TryGetValue(key, out cachedValue))
            {
                return cachedValue!;
            }

            var value = await factory();

            // Chỉ cache giá trị khác null để tránh cache nhầm trạng thái không tìm thấy quá lâu
            if (value is not null)
            {
                Set(key, value, absoluteExpiration, slidingExpiration);
            }

            return value;
        }
        finally
        {
            keyLock.Release();
        }
    }

    public bool TryGetValue<T>(string key, out T? value)
    {
        if (string.IsNullOrWhiteSpace(key))
        {
            value = default;
            return false;
        }

        return _memoryCache.TryGetValue(key, out value);
    }

    public void Set<T>(
        string key,
        T value,
        TimeSpan? absoluteExpiration = null,
        TimeSpan? slidingExpiration = null)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(key);

        var options = new MemoryCacheEntryOptions
        {
            AbsoluteExpirationRelativeToNow = absoluteExpiration ?? DefaultAbsoluteExpiration,
            SlidingExpiration = slidingExpiration
        };

        options.RegisterPostEvictionCallback((evictedKey, _, _, _) =>
        {
            if (evictedKey is string k)
            {
                _keys.TryRemove(k, out _);
            }
        });

        _memoryCache.Set(key, value, options);
        _keys.TryAdd(key, 0);
    }

    public void Remove(string key)
    {
        if (string.IsNullOrWhiteSpace(key)) return;

        _memoryCache.Remove(key);
        _keys.TryRemove(key, out _);
    }

    public void RemoveByPrefix(string prefix)
    {
        if (string.IsNullOrWhiteSpace(prefix)) return;

        var matchedKeys = _keys.Keys
            .Where(k => k.StartsWith(prefix, StringComparison.Ordinal))
            .ToList();

        foreach (var key in matchedKeys)
        {
            _memoryCache.Remove(key);
            _keys.TryRemove(key, out _);
        }
    }
}

/// <summary>
/// No-op fallback dùng khi unit test khởi tạo Service trực tiếp mà không truyền ICacheService.
/// </summary>
public sealed class NullCacheService : ICacheService
{
    public static readonly NullCacheService Instance = new();

    private NullCacheService() { }

    public Task<T> GetOrCreateAsync<T>(
        string key,
        Func<Task<T>> factory,
        TimeSpan? absoluteExpiration = null,
        TimeSpan? slidingExpiration = null,
        CancellationToken cancellationToken = default)
        => factory();

    public bool TryGetValue<T>(string key, out T? value)
    {
        value = default;
        return false;
    }

    public void Set<T>(
        string key,
        T value,
        TimeSpan? absoluteExpiration = null,
        TimeSpan? slidingExpiration = null) { }

    public void Remove(string key) { }

    public void RemoveByPrefix(string prefix) { }
}
