using MC_BE.Core.Entities;
using MC_BE.Core.Entities.Chat;
using MC_BE.Core.Enums.Chat;
using MC_BE.Features.Chat.Services;
using MC_BE.Shared.Data;
using MC_BE.Shared.Services.Interfaces;
using Microsoft.EntityFrameworkCore;
using Moq;
using Xunit;

namespace MC_BE.Tests.Features.Chat.ChatServiceTests;

public class ChatConversationTests : ChatFixture
{
    [Fact]
    public async Task Create_NewConversation_NormalizesUserIdsAndReturnsOtherUser()
    {
        var result = await _service.CreateOrGetConversationAsync(2, 1);
        var saved = Assert.Single(await _db.Conversations.ToListAsync());
        Assert.Equal(1, saved.User1Id);
        Assert.Equal(2, saved.User2Id);
        Assert.Equal(saved.ConversationId, result.ConversationId);
        Assert.Equal(1, result.OtherUserId);
        Assert.Equal("User 1", result.OtherUserName);
        Assert.Equal(0, result.UnreadCount);
        Assert.Null(result.LastMessage);
    }

    [Fact]
    public async Task Create_ExistingConversation_ReturnsSameIdInBothDirections()
    {
        var first = await _service.CreateOrGetConversationAsync(1, 2);
        var same = await _service.CreateOrGetConversationAsync(1, 2);
        var reverse = await _service.CreateOrGetConversationAsync(2, 1);
        Assert.Equal(first.ConversationId, same.ConversationId);
        Assert.Equal(first.ConversationId, reverse.ConversationId);
        Assert.Equal(1, reverse.OtherUserId);
        Assert.Single(await _db.Conversations.ToListAsync());
    }

    [Fact]
    public async Task Create_Self_ThrowsArgumentException()
    {
        await Assert.ThrowsAsync<ArgumentException>(() => _service.CreateOrGetConversationAsync(1, 1));
        Assert.Empty(await _db.Conversations.ToListAsync());
    }

    [Theory]
    [InlineData(4)]
    [InlineData(999)]
    public async Task Create_UnavailableUser_ThrowsKeyNotFoundException(int otherId)
    {
        await Assert.ThrowsAsync<KeyNotFoundException>(() => _service.CreateOrGetConversationAsync(1, otherId));
        Assert.Empty(await _db.Conversations.ToListAsync());
    }

    [Fact]
    public async Task GetConversations_NoConversations_ReturnsEmpty()
    {
        Assert.Empty(await _service.GetConversationsAsync(1));
    }

    [Fact]
    public async Task GetConversations_FiltersMembershipAndSortsByActivity()
    {
        var now = DateTime.UtcNow;
        _db.Conversations.AddRange(
            new Conversation { ConversationId = 10, User1Id = 1, User2Id = 2, CreatedAt = now.AddDays(-3), LastMessageAt = now },
            new Conversation { ConversationId = 11, User1Id = 3, User2Id = 1, CreatedAt = now.AddDays(-1) },
            new Conversation { ConversationId = 12, User1Id = 2, User2Id = 3, CreatedAt = now });
        await _db.SaveChangesAsync();
        var result = await _service.GetConversationsAsync(1);
        Assert.Equal(new[] { 10, 11 }, result.Select(x => x.ConversationId).ToArray());
        Assert.Equal(new[] { 2, 3 }, result.Select(x => x.OtherUserId).ToArray());
    }

    [Theory]
    [InlineData(1)]
    [InlineData(2)]
    public async Task EnsureMember_Participant_Succeeds(int userId)
    {
        var conversation = await _service.CreateOrGetConversationAsync(1, 2);
        await _service.EnsureConversationMemberAsync(userId, conversation.ConversationId);
    }

    [Fact]
    public async Task EnsureMember_Outsider_ThrowsUnauthorizedAccessException()
    {
        var conversation = await _service.CreateOrGetConversationAsync(1, 2);
        await Assert.ThrowsAsync<UnauthorizedAccessException>(() => _service.EnsureConversationMemberAsync(3, conversation.ConversationId));
    }

    [Fact]
    public async Task EnsureMember_MissingConversation_ThrowsKeyNotFoundException()
    {
        await Assert.ThrowsAsync<KeyNotFoundException>(() => _service.EnsureConversationMemberAsync(1, 999));
    }

    [Fact]
    public async Task GetConversations_ReturnsLatestMessageAndUnreadCount()
    {
        // Arrange
        var conversation = await _service.CreateOrGetConversationAsync(1, 2);
        var id = conversation.ConversationId;
        _db.ChatMessages.AddRange(
            new ChatMessage { MessageId = 101, ConversationId = id, SenderId = 2, Content = "Read", MessageType = ChatMessageType.TEXT },
            new ChatMessage { MessageId = 102, ConversationId = id, SenderId = 1, Content = "Own", MessageType = ChatMessageType.TEXT },
            new ChatMessage { MessageId = 103, ConversationId = id, SenderId = 2, Content = "Latest", MessageType = ChatMessageType.TEXT });
        _db.ConversationReads.Add(new ConversationRead { ConversationId = id, UserId = 1, LastReadMessageId = 101 });
        await _db.SaveChangesAsync();

        // Act
        var result = Assert.Single(await _service.GetConversationsAsync(1));

        // Assert
        Assert.Equal(1, result.UnreadCount);
        Assert.NotNull(result.LastMessage);
        Assert.Equal(103L, result.LastMessage!.MessageId);
        Assert.Equal("Latest", result.LastMessage.Content);
    }

}
