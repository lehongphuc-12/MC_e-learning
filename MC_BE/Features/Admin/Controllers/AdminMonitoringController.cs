using System.Diagnostics;
using MC_BE.Core.DTOs;
using MC_BE.Features.Admin.DTOs;
using MC_BE.Shared.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MC_BE.Features.Admin.Controllers;

[ApiController]
[Route("api/admin")]
[Authorize(Roles = "Admin")]
public sealed class AdminMonitoringController(
    SmartMcDbContext context,
    IConfiguration configuration,
    IHttpClientFactory httpClientFactory) : ControllerBase
{
    [HttpGet("system-monitoring")]
    public async Task<ActionResult<ApiResponse<SystemMonitoringDto>>> GetSystemMonitoring(CancellationToken cancellationToken)
    {
        var process = Process.GetCurrentProcess();
        var uptimeMinutes = Math.Round((DateTime.UtcNow - process.StartTime.ToUniversalTime()).TotalMinutes, 1);
        var memoryUsedMb = Math.Round(process.WorkingSet64 / (1024.0 * 1024.0), 1);

        var backend = new BackendHealthDto(
            Status: "Online",
            UptimeMinutes: Math.Max(0, uptimeMinutes),
            MemoryUsedMb: memoryUsedMb
        );

        var dbStatus = "Offline";
        var dbStopwatch = Stopwatch.StartNew();
        try
        {
            var canConnect = await context.Database.CanConnectAsync(cancellationToken);
            dbStatus = canConnect ? "Online" : "Offline";
        }
        catch
        {
            dbStatus = "Offline";
        }
        finally
        {
            dbStopwatch.Stop();
        }

        var database = new DependencyHealthDto(
            Status: dbStatus,
            ResponseTimeMs: dbStopwatch.ElapsedMilliseconds
        );

        var aiStatus = "Offline";
        var aiStopwatch = Stopwatch.StartNew();
        var aiBaseUrl = configuration["AIService:BaseUrl"];

        if (!string.IsNullOrWhiteSpace(aiBaseUrl))
        {
            try
            {
                using var cts = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
                cts.CancelAfter(TimeSpan.FromSeconds(3));

                var client = httpClientFactory.CreateClient();
                using var response = await client.GetAsync(aiBaseUrl, cts.Token);
                aiStatus = (int)response.StatusCode < 500 ? "Online" : "Offline";
            }
            catch
            {
                aiStatus = "Offline";
            }
        }
        aiStopwatch.Stop();

        var aiService = new DependencyHealthDto(
            Status: aiStatus,
            ResponseTimeMs: aiStopwatch.ElapsedMilliseconds
        );

        var result = new SystemMonitoringDto(
            Backend: backend,
            Database: database,
            AiService: aiService,
            HasCriticalIssue: database.Status == "Offline"
        );

        return Ok(ApiResponse<SystemMonitoringDto>.SuccessResponse(result));
    }
}
