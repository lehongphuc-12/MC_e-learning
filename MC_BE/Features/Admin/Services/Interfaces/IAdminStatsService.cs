using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using MC_BE.Features.Admin.DTOs;

namespace MC_BE.Features.Admin.Services.Interfaces;

public interface IAdminStatsService
{
    Task<AdminStatsDto> GetDashboardStatsAsync(DateOnly? trafficEndDate = null);
    Task<List<RevenueDataPointDto>> GetRevenueChartAsync(int? year = null);
    Task<List<SystemLogDto>> GetSystemLogsAsync();
    Task<PlatformSettingsDto> GetPlatformSettingsAsync();
    Task<bool> UpdatePlatformSettingsAsync(PlatformSettingsDto settings);
}
