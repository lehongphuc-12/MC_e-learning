using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using MC_BE.Core.DTOs;
using MC_BE.Core.Entities;
using MC_BE.Features.Forum.DTOs;
using MC_BE.Features.Forum.Services.Interfaces;
using MC_BE.Shared.Data;
using Microsoft.EntityFrameworkCore;

namespace MC_BE.Features.Forum.Services;

public class AdminForumService : IAdminForumService
{
    private readonly SmartMcDbContext _context;

    public AdminForumService(SmartMcDbContext context)
    {
        _context = context;
    }

    public async Task<PaginatedResult<ForumReportDto>> GetReportsAsync(int page, int limit, string? status, string? targetType)
    {
        var query = _context.ForumReports
            .Include(r => r.Reporter)
            .Include(r => r.ResolvedBy)
            .Include(r => r.Post).ThenInclude(p => p!.Author)
            .Include(r => r.Post).ThenInclude(p => p!.Topic)
            .Include(r => r.Comment).ThenInclude(c => c!.Author)
            .AsNoTracking();

        if (!string.IsNullOrWhiteSpace(status))
        {
            query = query.Where(r => r.Status == status.ToUpper());
        }

        if (!string.IsNullOrWhiteSpace(targetType))
        {
            query = query.Where(r => r.TargetType == targetType.ToUpper());
        }

        var totalItems = await query.CountAsync();
        page = page > 0 ? page : 1;
        limit = limit > 0 ? limit : 10;

        var reports = await query
            .OrderByDescending(r => r.CreatedAt)
            .Skip((page - 1) * limit)
            .Take(limit)
            .ToListAsync();

        var reportPostIds = reports
            .Where(r => r.TargetType == "POST" && r.PostId.HasValue)
            .Select(r => r.PostId!.Value)
            .Distinct()
            .ToList();
        var latestModerationMap = await GetLatestModerationsByPostIdsAsync(reportPostIds);

        var items = reports.Select(r =>
        {
            int authorId = 0;
            string authorName = "N/A";
            string? authorEmail = null;
            string targetStatus = "ACTIVE";
            string? postTitle = null;
            string? postContent = null;
            string? postImageUrl = null;
            string? postTopicName = null;
            string? commentSnippet = null;
            string? commentContent = null;
            string? commentImageUrl = null;

            if (r.TargetType == "POST" && r.Post != null)
            {
                authorId = r.Post.AuthorId;
                authorName = r.Post.Author?.FullName ?? "Học viên";
                authorEmail = r.Post.Author?.Email;
                targetStatus = r.Post.Status;
                postTitle = r.Post.Title;
                postContent = r.Post.Content;
                postImageUrl = r.Post.ImageUrl;
                postTopicName = r.Post.Topic?.Name;
            }
            else if (r.TargetType == "COMMENT" && r.Comment != null)
            {
                authorId = r.Comment.AuthorId;
                authorName = r.Comment.Author?.FullName ?? "Học viên";
                authorEmail = r.Comment.Author?.Email;
                targetStatus = r.Comment.Status;
                commentContent = r.Comment.Content;
                commentImageUrl = r.Comment.ImageUrl;
                commentSnippet = r.Comment.Content.Length > 80 ? r.Comment.Content.Substring(0, 80) + "..." : r.Comment.Content;
            }

            return new ForumReportDto
            {
                ReportId = r.ReportId,
                ReporterId = r.ReporterId,
                ReporterName = r.Reporter?.FullName ?? "Người dùng",
                TargetType = r.TargetType,
                PostId = r.PostId,
                PostTitle = postTitle,
                PostContent = postContent,
                PostImageUrl = postImageUrl,
                PostTopicName = postTopicName,
                CommentId = r.CommentId,
                CommentSnippet = commentSnippet,
                CommentContent = commentContent,
                CommentImageUrl = commentImageUrl,
                AuthorId = authorId,
                AuthorName = authorName,
                AuthorEmail = authorEmail,
                TargetStatus = targetStatus,
                Reason = r.Reason,
                Details = r.Details,
                Status = r.Status,
                CreatedAt = r.CreatedAt,
                ResolvedAt = r.ResolvedAt,
                ResolvedByName = r.ResolvedBy?.FullName,
                LatestModeration = r.PostId.HasValue && latestModerationMap.TryGetValue(r.PostId.Value, out var mod) ? mod : null
            };
        }).ToList();

        return new PaginatedResult<ForumReportDto>(items, totalItems, page, limit);
    }

    public async Task<PaginatedResult<ForumPostDto>> GetAdminPostsAsync(int page, int limit, int? topicId, string? status, string? search)
    {
        var query = _context.ForumPosts
            .Include(p => p.Topic)
            .Include(p => p.Author)
            .AsNoTracking();

        if (topicId.HasValue && topicId.Value > 0)
        {
            query = query.Where(p => p.TopicId == topicId.Value);
        }

        if (!string.IsNullOrWhiteSpace(status))
        {
            query = query.Where(p => p.Status == status.ToUpper());
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim().ToLower();
            query = query.Where(p => p.Title.ToLower().Contains(s)
                || p.Content.ToLower().Contains(s)
                || (p.Author != null && p.Author.FullName.ToLower().Contains(s)));
        }

        var totalItems = await query.CountAsync();
        page = page > 0 ? page : 1;
        limit = limit > 0 ? limit : 10;

        var posts = await query
            .OrderByDescending(p => p.CreatedAt)
            .Skip((page - 1) * limit)
            .Take(limit)
            .ToListAsync();

        var postIds = posts.Select(p => p.PostId).ToList();
        var latestModerationMap = await GetLatestModerationsByPostIdsAsync(postIds);

        var items = posts.Select(p => new ForumPostDto
        {
            PostId = p.PostId,
            TopicId = p.TopicId,
            TopicName = p.Topic?.Name ?? "Chung",
            TopicSlug = p.Topic?.Slug ?? "",
            AuthorId = p.AuthorId,
            AuthorName = p.Author?.FullName ?? "Học viên",
            AuthorEmail = p.Author?.Email,
            AuthorAvatar = p.Author?.AvatarUrl,
            AuthorRole = p.Author?.Role?.RoleName ?? "Student",
            Title = p.Title,
            Content = p.Content,
            ImageUrl = p.ImageUrl,
            ViewsCount = p.ViewsCount,
            ReactionsCount = p.ReactionsCount,
            CommentsCount = p.CommentsCount,
            ReportsCount = p.ReportsCount,
            Status = p.Status,
            IsPinned = p.IsPinned,
            IsLocked = p.IsLocked,
            IsAnonymous = p.IsAnonymous,
            CreatedAt = p.CreatedAt,
            UpdatedAt = p.UpdatedAt,
            LatestModeration = latestModerationMap.TryGetValue(p.PostId, out var mod) ? mod : null
        }).ToList();

        return new PaginatedResult<ForumPostDto>(items, totalItems, page, limit);
    }

    public async Task<bool> ResolveReportAsync(int reportId, int adminId, string action, string? reason = null)
    {
        var report = await _context.ForumReports.FirstOrDefaultAsync(r => r.ReportId == reportId);
        if (report is null) return false;

        report.Status = action.ToUpper() == "DISMISS" ? "DISMISSED" : "RESOLVED";
        report.ResolvedAt = DateTime.UtcNow;
        report.ResolvedById = adminId;

        if (action.ToUpper() == "HIDE")
        {
            if (report.TargetType == "POST" && report.PostId.HasValue)
            {
                await ModeratePostInternalAsync(report.PostId.Value, adminId, "HIDDEN_BY_ADMIN", reason, report.ReportId);
            }
            else if (report.TargetType == "COMMENT" && report.CommentId.HasValue)
            {
                await UpdateCommentStatusAsync(report.CommentId.Value, adminId, "HIDDEN_BY_ADMIN");
            }
        }
        else if (action.ToUpper() == "DELETE")
        {
            if (report.TargetType == "POST" && report.PostId.HasValue)
            {
                await ModeratePostInternalAsync(report.PostId.Value, adminId, "DELETED", reason, report.ReportId);
            }
            else if (report.TargetType == "COMMENT" && report.CommentId.HasValue)
            {
                await UpdateCommentStatusAsync(report.CommentId.Value, adminId, "DELETED");
            }
        }

        _context.ForumReports.Update(report);
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> RestorePostAsync(int postId, int adminId)
    {
        var post = await _context.ForumPosts.FirstOrDefaultAsync(p => p.PostId == postId);
        if (post is null) return false;

        post.Status = "PUBLISHED";
        post.RestoredAt = DateTime.UtcNow;
        post.ReportsCount = 0;
        post.UpdatedAt = DateTime.UtcNow;

        _context.ForumPosts.Update(post);

        var pendingReports = await _context.ForumReports
            .Where(r => r.TargetType == "POST" && r.PostId == postId && r.Status == "PENDING")
            .ToListAsync();

        foreach (var r in pendingReports)
        {
            r.Status = "RESOLVED";
            r.ResolvedAt = DateTime.UtcNow;
            r.ResolvedById = adminId;
        }

        _context.ForumReports.UpdateRange(pendingReports);

        var pendingAppeals = await _context.ForumPostModerations
            .Where(m => m.PostId == postId && m.AppealStatus == "PENDING")
            .ToListAsync();

        foreach (var appeal in pendingAppeals)
        {
            appeal.AppealStatus = "APPROVED";
            appeal.AppealReviewedAt = DateTime.UtcNow;
            appeal.AppealReviewedByAdminId = adminId;
        }

        if (pendingAppeals.Count > 0)
        {
            _context.ForumPostModerations.UpdateRange(pendingAppeals);
        }

        _context.Notifications.Add(new Notification
        {
            UserId = post.AuthorId,
            Type = "forum_moderation_restored",
            Title = "Bài viết của bạn đã được khôi phục",
            Message = $"Bài viết '{post.Title}' của bạn đã được quản trị viên xem xét và khôi phục hiển thị công khai.",
            Url = $"/forum/posts/{post.PostId}",
            DedupKey = $"forum_restore:{post.PostId}:{DateTime.UtcNow.Ticks}",
            IsRead = false,
            CreatedAt = DateTime.UtcNow
        });

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> UpdatePostStatusAsync(int postId, int adminId, string status, string? reason = null)
    {
        return await ModeratePostInternalAsync(postId, adminId, status, reason, null);
    }

    public async Task<PaginatedResult<ForumPostModerationDto>> GetAppealsAsync(int page, int limit, string? appealStatus)
    {
        var query = _context.ForumPostModerations
            .AsNoTracking()
            .Include(m => m.Author)
            .Include(m => m.Admin)
            .Include(m => m.Post)
            .Include(m => m.AppealReviewedByAdmin)
            .Where(m => m.AppealStatus != null);

        if (!string.IsNullOrWhiteSpace(appealStatus) && !appealStatus.Equals("ALL", StringComparison.OrdinalIgnoreCase))
        {
            var normalized = appealStatus.Trim().ToUpper();
            query = query.Where(m => m.AppealStatus == normalized);
        }

        var totalItems = await query.CountAsync();
        page = page > 0 ? page : 1;
        limit = limit > 0 ? limit : 10;

        var rows = await query
            .OrderByDescending(m => m.AppealedAt ?? m.ActionAt)
            .ThenByDescending(m => m.ModerationId)
            .Skip((page - 1) * limit)
            .Take(limit)
            .ToListAsync();

        var items = rows.Select(MapModerationDto).ToList();
        return new PaginatedResult<ForumPostModerationDto>(items, totalItems, page, limit);
    }

    public async Task<int> GetPendingAppealsCountAsync()
    {
        return await _context.ForumPostModerations
            .AsNoTracking()
            .CountAsync(m => m.AppealStatus == "PENDING");
    }

    public async Task<bool> ApprovePostAppealAsync(int moderationId, int adminId)
    {
        var moderation = await _context.ForumPostModerations
            .Include(m => m.Post)
            .FirstOrDefaultAsync(m => m.ModerationId == moderationId);
        if (moderation is null || moderation.AppealStatus != "PENDING") return false;

        var post = moderation.Post ?? await _context.ForumPosts.FirstOrDefaultAsync(p => p.PostId == moderation.PostId);
        if (post is not null)
        {
            post.Status = "PUBLISHED";
            post.RestoredAt = DateTime.UtcNow;
            post.ReportsCount = 0;
            post.UpdatedAt = DateTime.UtcNow;
            if (string.IsNullOrWhiteSpace(post.Title)) post.Title = moderation.PostTitle;
            if (string.IsNullOrWhiteSpace(post.Content)) post.Content = moderation.PostContentSnapshot;
            _context.ForumPosts.Update(post);

            var pendingReports = await _context.ForumReports
                .Where(r => r.TargetType == "POST" && r.PostId == post.PostId && r.Status == "PENDING")
                .ToListAsync();
            foreach (var r in pendingReports)
            {
                r.Status = "RESOLVED";
                r.ResolvedAt = DateTime.UtcNow;
                r.ResolvedById = adminId;
            }
            if (pendingReports.Count > 0) _context.ForumReports.UpdateRange(pendingReports);
        }

        moderation.AppealStatus = "APPROVED";
        moderation.AppealReviewedAt = DateTime.UtcNow;
        moderation.AppealReviewedByAdminId = adminId;
        _context.ForumPostModerations.Update(moderation);

        _context.Notifications.Add(new Notification
        {
            UserId = moderation.AuthorId,
            Type = "forum_moderation_restored",
            Title = "Giải trình bài viết đã được chấp nhận",
            Message = $"Giải trình của bạn cho bài viết '{moderation.PostTitle}' đã được chấp nhận. Bài viết đã được khôi phục.",
            Url = $"/forum/posts/{moderation.PostId}",
            DedupKey = $"forum_appeal_approve:{moderation.ModerationId}:{DateTime.UtcNow.Ticks}",
            IsRead = false,
            CreatedAt = DateTime.UtcNow
        });

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> RejectPostAppealAsync(int moderationId, int adminId, string? reviewNote = null)
    {
        var moderation = await _context.ForumPostModerations.FirstOrDefaultAsync(m => m.ModerationId == moderationId);
        if (moderation is null || moderation.AppealStatus != "PENDING") return false;

        var trimmedNote = string.IsNullOrWhiteSpace(reviewNote) ? null : reviewNote.Trim();
        moderation.AppealStatus = "REJECTED";
        moderation.AppealReviewNote = trimmedNote;
        moderation.AppealReviewedAt = DateTime.UtcNow;
        moderation.AppealReviewedByAdminId = adminId;

        _context.ForumPostModerations.Update(moderation);

        var noteSuffix = trimmedNote != null ? $" Ghi chú: {trimmedNote}" : string.Empty;
        _context.Notifications.Add(new Notification
        {
            UserId = moderation.AuthorId,
            Type = "forum_moderation",
            Title = "Yêu cầu xem xét lại bài viết đã bị từ chối",
            Message = $"Yêu cầu xem xét lại bài viết '{moderation.PostTitle}' của bạn đã bị từ chối.{noteSuffix}",
            Url = $"/forum/violation/{moderation.ModerationId}",
            DedupKey = $"forum_appeal_reject:{moderation.ModerationId}:{DateTime.UtcNow.Ticks}",
            IsRead = false,
            CreatedAt = DateTime.UtcNow
        });

        await _context.SaveChangesAsync();
        return true;
    }

    private async Task<bool> ModeratePostInternalAsync(int postId, int adminId, string status, string? reason, int? reportId)
    {
        var post = await _context.ForumPosts.FirstOrDefaultAsync(p => p.PostId == postId);
        if (post is null) return false;

        var normalizedStatus = status.ToUpper();
        post.Status = normalizedStatus;
        post.UpdatedAt = DateTime.UtcNow;
        _context.ForumPosts.Update(post);

        if (normalizedStatus == "HIDDEN_BY_ADMIN" || normalizedStatus == "DELETED")
        {
            var effectiveReason = string.IsNullOrWhiteSpace(reason)
                ? "Vi phạm tiêu chuẩn cộng đồng."
                : reason.Trim();
            var actionType = normalizedStatus == "DELETED" ? "DELETED" : "HIDDEN";

            var moderation = new ForumPostModeration
            {
                PostId = post.PostId,
                AuthorId = post.AuthorId,
                AdminId = adminId,
                ReportId = reportId,
                ActionType = actionType,
                Reason = effectiveReason,
                PostTitle = post.Title,
                PostContentSnapshot = post.Content,
                PostImageUrlSnapshot = post.ImageUrl,
                PostCreatedAtSnapshot = post.CreatedAt,
                ActionAt = DateTime.UtcNow
            };

            _context.ForumPostModerations.Add(moderation);
            await _context.SaveChangesAsync();

            var title = actionType == "DELETED"
                ? "Bài viết của bạn đã bị xóa vĩnh viễn"
                : "Bài viết của bạn đã bị ẩn";

            var message = actionType == "DELETED"
                ? $"Bài viết '{post.Title}' của bạn đã bị quản trị viên xóa vĩnh viễn. Lý do: {effectiveReason}"
                : $"Bài viết '{post.Title}' của bạn đã bị quản trị viên ẩn do vi phạm tiêu chuẩn cộng đồng. Lý do: {effectiveReason}";

            _context.Notifications.Add(new Notification
            {
                UserId = post.AuthorId,
                Type = "forum_moderation",
                Title = title,
                Message = message,
                Url = $"/forum/violation/{moderation.ModerationId}",
                DedupKey = $"forum_mod:{moderation.ModerationId}",
                IsRead = false,
                CreatedAt = DateTime.UtcNow
            });
        }

        await _context.SaveChangesAsync();
        return true;
    }

    private async Task<Dictionary<int, ForumPostModerationDto>> GetLatestModerationsByPostIdsAsync(List<int> postIds)
    {
        if (postIds.Count == 0) return new Dictionary<int, ForumPostModerationDto>();

        var rows = await _context.ForumPostModerations
            .AsNoTracking()
            .Include(m => m.Author)
            .Include(m => m.Admin)
            .Include(m => m.Post)
            .Include(m => m.AppealReviewedByAdmin)
            .Where(m => postIds.Contains(m.PostId))
            .OrderByDescending(m => m.ActionAt)
            .ThenByDescending(m => m.ModerationId)
            .ToListAsync();

        var result = new Dictionary<int, ForumPostModerationDto>();
        foreach (var m in rows)
        {
            if (result.ContainsKey(m.PostId)) continue;
            result[m.PostId] = MapModerationDto(m);
        }

        return result;
    }

    private static ForumPostModerationDto MapModerationDto(ForumPostModeration m)
    {
        return new ForumPostModerationDto
        {
            ModerationId = m.ModerationId,
            PostId = m.PostId,
            AuthorId = m.AuthorId,
            AuthorName = m.Author?.FullName ?? "Học viên",
            AuthorEmail = m.Author?.Email,
            AdminId = m.AdminId,
            AdminName = m.Admin?.FullName ?? "Quản trị viên",
            ReportId = m.ReportId,
            ActionType = m.ActionType,
            Reason = m.Reason,
            PostTitle = m.PostTitle,
            PostContentSnapshot = m.PostContentSnapshot,
            PostImageUrlSnapshot = m.PostImageUrlSnapshot,
            PostCreatedAtSnapshot = m.PostCreatedAtSnapshot,
            ActionAt = m.ActionAt,
            CurrentPostStatus = m.Post?.Status ?? m.ActionType,
            AppealMessage = m.AppealMessage,
            AppealedAt = m.AppealedAt,
            AppealStatus = m.AppealStatus,
            AppealReviewNote = m.AppealReviewNote,
            AppealReviewedAt = m.AppealReviewedAt,
            AppealReviewedByAdminName = m.AppealReviewedByAdmin?.FullName
        };
    }

    public async Task<bool> RestoreCommentAsync(int commentId, int adminId)
    {
        var comment = await _context.ForumComments.FirstOrDefaultAsync(c => c.CommentId == commentId);
        if (comment is null) return false;

        comment.Status = "ACTIVE";
        comment.RestoredAt = DateTime.UtcNow;
        comment.ReportsCount = 0;
        comment.UpdatedAt = DateTime.UtcNow;

        _context.ForumComments.Update(comment);

        var pendingReports = await _context.ForumReports
            .Where(r => r.TargetType == "COMMENT" && r.CommentId == commentId && r.Status == "PENDING")
            .ToListAsync();

        foreach (var r in pendingReports)
        {
            r.Status = "RESOLVED";
            r.ResolvedAt = DateTime.UtcNow;
            r.ResolvedById = adminId;
        }

        _context.ForumReports.UpdateRange(pendingReports);
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> UpdateCommentStatusAsync(int commentId, int adminId, string status)
    {
        var comment = await _context.ForumComments.FirstOrDefaultAsync(c => c.CommentId == commentId);
        if (comment is null) return false;

        comment.Status = status.ToUpper();
        comment.UpdatedAt = DateTime.UtcNow;

        _context.ForumComments.Update(comment);
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<ForumTopicDto> CreateTopicAsync(CreateForumTopicDto request)
    {
        var slug = !string.IsNullOrWhiteSpace(request.Slug)
            ? request.Slug.Trim().ToLower()
            : request.Name.Trim().ToLower().Replace(" ", "-");

        var topic = new ForumTopic
        {
            Name = request.Name.Trim(),
            Slug = slug,
            Description = request.Description?.Trim(),
            Icon = request.Icon?.Trim() ?? "MessageSquare",
            OrderIndex = request.OrderIndex,
            Status = "ACTIVE",
            CreatedAt = DateTime.UtcNow
        };

        _context.ForumTopics.Add(topic);
        await _context.SaveChangesAsync();

        return new ForumTopicDto
        {
            TopicId = topic.TopicId,
            Name = topic.Name,
            Slug = topic.Slug,
            Description = topic.Description,
            Icon = topic.Icon,
            OrderIndex = topic.OrderIndex,
            PostsCount = 0
        };
    }

    public async Task<ForumTopicDto?> UpdateTopicAsync(int topicId, CreateForumTopicDto request)
    {
        var topic = await _context.ForumTopics.FirstOrDefaultAsync(t => t.TopicId == topicId);
        if (topic is null) return null;

        topic.Name = request.Name.Trim();
        if (!string.IsNullOrWhiteSpace(request.Slug))
        {
            topic.Slug = request.Slug.Trim().ToLower();
        }
        topic.Description = request.Description?.Trim();
        topic.Icon = request.Icon?.Trim();
        topic.OrderIndex = request.OrderIndex;

        _context.ForumTopics.Update(topic);
        await _context.SaveChangesAsync();

        return new ForumTopicDto
        {
            TopicId = topic.TopicId,
            Name = topic.Name,
            Slug = topic.Slug,
            Description = topic.Description,
            Icon = topic.Icon,
            OrderIndex = topic.OrderIndex,
            PostsCount = await _context.ForumPosts.CountAsync(p => p.TopicId == topicId && p.Status == "PUBLISHED")
        };
    }

    public async Task<bool> DeleteTopicAsync(int topicId)
    {
        var topic = await _context.ForumTopics.FirstOrDefaultAsync(t => t.TopicId == topicId);
        if (topic is null) return false;

        topic.Status = "INACTIVE";
        _context.ForumTopics.Update(topic);
        await _context.SaveChangesAsync();
        return true;
    }
}
