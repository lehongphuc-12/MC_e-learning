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

public abstract class ChatFixture : IDisposable
{
    protected readonly SmartMcDbContext _db;
    protected readonly ChatService _service;
    protected readonly Mock<ICloudinaryService> Cloud = new();

    protected ChatFixture()
    {
        _db = new SmartMcDbContext(new DbContextOptionsBuilder<SmartMcDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);
        _db.Database.EnsureCreated();
        var role = new Role { RoleName = "ChatTestRole" };
        _db.Roles.Add(role);
        _db.SaveChanges();
        _db.Users.AddRange(Enumerable.Range(1, 4).Select(id => new User
        {
            UserId = id, RoleId = role.RoleId, FullName = $"User {id}",
            Email = $"user{id}@example.com", Status = id == 4 ? "INACTIVE" : "ACTIVE"
        }));
        _db.SaveChanges();
        _service = new ChatService(_db, Cloud.Object);
    }

    public void Dispose() => _db.Dispose();
}
