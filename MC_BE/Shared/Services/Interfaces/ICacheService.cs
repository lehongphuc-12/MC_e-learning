using System;
using System.Threading;
using System.Threading.Tasks;

namespace MC_BE.Shared.Services.Interfaces;

/// <summary>
/// Abstraction cho lớp Cache dùng chung toàn hệ thống.
/// Hiện tại triển khai bằng IMemoryCache (MemoryCacheService), sau này có thể chuyển sang Redis
/// mà không cần sửa code ở các Feature Service.
/// </summary>
public interface ICacheService
{
    /// <summary>
    /// Lấy giá trị từ cache; nếu chưa có thì gọi <paramref name="factory"/> một lần duy nhất
    /// (chống cache stampede) rồi lưu vào cache.
    /// </summary>
    Task<T> GetOrCreateAsync<T>(
        string key,
        Func<Task<T>> factory,
        TimeSpan? absoluteExpiration = null,
        TimeSpan? slidingExpiration = null,
        CancellationToken cancellationToken = default);

    bool TryGetValue<T>(string key, out T? value);

    void Set<T>(
        string key,
        T value,
        TimeSpan? absoluteExpiration = null,
        TimeSpan? slidingExpiration = null);

    void Remove(string key);

    /// <summary>
    /// Xóa toàn bộ cache key bắt đầu bằng <paramref name="prefix"/>.
    /// </summary>
    void RemoveByPrefix(string prefix);
}
