namespace MC_BE.Features.Admin.DTOs;

public sealed record SystemMonitoringDto(
    BackendHealthDto Backend,
    DependencyHealthDto Database,
    DependencyHealthDto AiService,
    bool HasCriticalIssue
);

public sealed record BackendHealthDto(
    string Status,
    double UptimeMinutes,
    double MemoryUsedMb
);

public sealed record DependencyHealthDto(
    string Status,
    long ResponseTimeMs
);
