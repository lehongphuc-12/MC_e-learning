using MC_BE.Shared.Data;
using MC_BE.Shared.Services.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace MC_BE.Shared.Services;

public sealed class PaymentReconciliationWorker(IServiceScopeFactory scopes, ILogger<PaymentReconciliationWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var cursor = 0;
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                using var batchScope = scopes.CreateScope();
                var db = batchScope.ServiceProvider.GetRequiredService<SmartMcDbContext>();
                var recent = DateTime.UtcNow.AddDays(-7);
                var cutoff = DateTime.UtcNow.AddSeconds(-60);
                var batch = await db.Payments.AsNoTracking()
                    .Where(p => p.PaymentId > cursor && p.PaymentMethod == "PAYOS" && p.CreatedAt < cutoff &&
                        (p.Status == "PENDING" || (p.CreatedAt >= recent && (p.Status == "FAILED" || p.Status == "CANCELLED" || p.Status == "EXPIRED"))))
                    .OrderBy(p => p.PaymentId).Take(30)
                    .Select(p => new { p.PaymentId, p.LearnerId }).ToListAsync(stoppingToken);
                if (batch.Count == 0) cursor = 0;
                foreach (var payment in batch)
                {
                    stoppingToken.ThrowIfCancellationRequested();
                    cursor = payment.PaymentId;
                    try
                    {
                        using var scope = scopes.CreateScope();
                        var service = scope.ServiceProvider.GetRequiredService<IPaymentService>();
                        var result = await service.SyncMyPaymentAsync(payment.LearnerId, payment.PaymentId);
                        if (!result.Success) logger.LogWarning("Payment reconciliation unresolved: PaymentId={PaymentId}", payment.PaymentId);
                    }
                    catch (Exception ex) when (!stoppingToken.IsCancellationRequested)
                    {
                        logger.LogWarning(ex, "Payment reconciliation failed: PaymentId={PaymentId}", payment.PaymentId);
                    }
                    await Task.Delay(500, stoppingToken);
                }
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
            catch (Exception ex) { logger.LogError(ex, "Payment reconciliation batch failed"); }
            try { await Task.Delay(TimeSpan.FromSeconds(60), stoppingToken); }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
        }
    }
}
