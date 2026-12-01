using System.Collections.Concurrent;
using System.Security.Claims;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.Logging;

namespace MC_BE.Features.Learning.Hubs;

public class LearningHub : Hub
{
    private readonly ILogger<LearningHub> _logger;

    private sealed record ActivePlaybackSession(
        string ConnectionId,
        int CourseId,
        int LessonId,
        string TabId);

    private static readonly ConcurrentDictionary<string, ActivePlaybackSession> ActivePlaybackByUser = new();
    private static readonly ConcurrentDictionary<string, string> UserByConnection = new();

    public LearningHub(ILogger<LearningHub> logger)
    {
        _logger = logger;
    }

    public async Task JoinCourse(int courseId)
    {
        await Groups.AddToGroupAsync(Context.ConnectionId, $"Course_{courseId}");
        _logger.LogInformation("SignalR: Client {ConnectionId} joined Course_{CourseId}", Context.ConnectionId, courseId);
    }

    public async Task LeaveCourse(int courseId)
    {
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"Course_{courseId}");
        _logger.LogInformation("SignalR: Client {ConnectionId} left Course_{CourseId}", Context.ConnectionId, courseId);
    }

    public async Task RegisterActivePlayback(int courseId, int lessonId, string tabId)
    {
        var userId = Context.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (string.IsNullOrWhiteSpace(userId)) return;

        UserByConnection[Context.ConnectionId] = userId;
        var nextSession = new ActivePlaybackSession(Context.ConnectionId, courseId, lessonId, tabId);

        ActivePlaybackSession? previousSession = null;
        ActivePlaybackByUser.AddOrUpdate(
            userId,
            nextSession,
            (_, existing) =>
            {
                previousSession = existing;
                return nextSession;
            });

        if (previousSession != null && previousSession.ConnectionId != Context.ConnectionId)
        {
            await Clients.Client(previousSession.ConnectionId).SendAsync("PlaybackSuperseded", new
            {
                courseId,
                lessonId,
                message = "Video đang được phát ở một tab hoặc thiết bị khác."
            });
        }
    }

    public override Task OnDisconnectedAsync(Exception? exception)
    {
        if (UserByConnection.TryRemove(Context.ConnectionId, out var userId) &&
            ActivePlaybackByUser.TryGetValue(userId, out var active) &&
            active.ConnectionId == Context.ConnectionId)
        {
            ActivePlaybackByUser.TryRemove(new KeyValuePair<string, ActivePlaybackSession>(userId, active));
        }

        return base.OnDisconnectedAsync(exception);
    }
}
