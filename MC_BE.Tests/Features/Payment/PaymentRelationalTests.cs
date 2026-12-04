using MC_BE.Core.DTOs;
using MC_BE.Core.Entities;
using MC_BE.Features.Courses.Services.Interfaces;
using MC_BE.Shared.Data;
using MC_BE.Shared.Services;
using MC_BE.Shared.Services.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using PayOS.Models.Webhooks;
using Npgsql;

namespace MC_BE.Tests.Features.Payment;

// Each case creates an isolated PostgreSQL database; never point this at production.
public sealed class PaymentRelationalTests : IAsyncLifetime
{
    private SmartMcDbContext db = null!;
    private readonly Mock<IPayOsService> gateway = new();
    private readonly Mock<ICourseCatalogService> catalog = new();
    private readonly Mock<ICourseGiftAccessService> gifts = new();
    private string connection = null!;
    private PaymentService Service => new(db, gateway.Object, catalog.Object, NullLogger<PaymentService>.Instance, gifts.Object, new PayOsTransactionRecorder(db));
    private AdminPaymentService Admin => new(db, gateway.Object, catalog.Object, gifts.Object, new PayOsTransactionRecorder(db));
    public async Task InitializeAsync()
    {
        var baseConnection = Environment.GetEnvironmentVariable("PAYMENT_TEST_POSTGRES") ?? throw new InvalidOperationException("Set PAYMENT_TEST_POSTGRES to a disposable PostgreSQL server connection string.");
        connection = new NpgsqlConnectionStringBuilder(baseConnection) { Database = "payment_test_" + Guid.NewGuid().ToString("N"), Pooling = false }.ConnectionString;
        db = new SmartMcDbContext(new DbContextOptionsBuilder<SmartMcDbContext>().UseNpgsql(connection).Options);
        // Create the actual EF model in a fresh database.
        await db.Database.EnsureCreatedAsync();
    }
    public async Task DisposeAsync()
    {
        if (db != null) { await db.Database.EnsureDeletedAsync(); await db.DisposeAsync(); }
    }
    private async Task<MC_BE.Core.Entities.Payment> Seed(string code = "123")
    {
        // Use the real model; temporarily disable FK triggers only for isolated fixture rows.
        await db.Database.OpenConnectionAsync();
        await db.Database.ExecuteSqlRawAsync("SET session_replication_role = replica");
        try
        {
            var p = new MC_BE.Core.Entities.Payment { LearnerId = 1, MerchantTxnRef = code, Amount = 100000, ExpiresAt = DateTime.UtcNow.AddMinutes(15) };
            db.Payments.Add(p); await db.SaveChangesAsync(); return p;
        }
        finally { await db.Database.ExecuteSqlRawAsync("SET session_replication_role = origin"); }
    }
    private void Remote(string status = "PAID")
    {
        gateway.Setup(x => x.GetPaymentInformationAsync(123)).ReturnsAsync(new PayOsQueryResultDto { RequestSucceeded = true, OrderCode = 123, Amount = 100000, AmountPaid = status == "PAID" ? 100000 : 0, AmountRemaining = status == "PAID" ? 0 : 100000, Status = status, Reference = "ref-123" });
        gateway.Setup(x => x.VerifyWebhookAsync(It.IsAny<Webhook>())).ReturnsAsync(new WebhookData { OrderCode = 123, Amount = 100000, Code = "00", Reference = "ref-123" });
    }
    [Theory]
    [InlineData("CANCELLED", "CANCELLED")][InlineData("CANCELED", "CANCELLED")][InlineData("FAILED", "FAILED")][InlineData("EXPIRED", "EXPIRED")]
    public async Task Sync_TerminalStatus_Persists(string remote, string expected)
    {
        var p = await Seed(); Remote(remote);
        Assert.True((await Service.SyncMyPaymentAsync(1, p.PaymentId)).Success);
        db.ChangeTracker.Clear(); Assert.Equal(expected, (await db.Payments.FindAsync(p.PaymentId))!.Status);
    }
    [Fact] public async Task Recorder_ReferenceIsIdempotentAndCannotMoveToAnotherPayment()
    {
        var p = await Seed(); var q = await Seed("456"); var r = new PayOsTransactionRecorder(db); var now = DateTime.UtcNow;
        Assert.True((await r.RecordSuccessfulAsync(p.PaymentId," ref ",100000,"00",null,true,now)).IsAccepted); await db.SaveChangesAsync();
        Assert.True((await r.RecordSuccessfulAsync(p.PaymentId,"ref",100000,"00",null,false,now)).IsAccepted); await db.SaveChangesAsync();
        Assert.False((await r.RecordSuccessfulAsync(q.PaymentId,"ref",100000,"00",null,false,now)).IsAccepted);
        var row = Assert.Single(await db.PaymentTransactions.ToListAsync()); Assert.True(row.SignatureValid); Assert.Equal(p.PaymentId,row.PaymentId);
    }
    [Fact] public async Task Webhook_Duplicate_DoesNotInsertTwice()
    {
        var p = await Seed(); Remote(); Assert.True(await Service.ProcessPayOsWebhookAsync(null!)); Assert.True(await Service.ProcessPayOsWebhookAsync(null!));
        db.ChangeTracker.Clear(); Assert.Equal("SUCCESS",(await db.Payments.FindAsync(p.PaymentId))!.Status); Assert.Single(await db.PaymentTransactions.ToListAsync());
    }
    [Fact] public async Task Sync_Paid_RecordsSuccess()
    {
        var p = await Seed(); Remote(); Assert.True((await Service.SyncMyPaymentAsync(1,p.PaymentId)).Success);
        db.ChangeTracker.Clear(); Assert.Equal("SUCCESS",(await db.Payments.FindAsync(p.PaymentId))!.Status); Assert.Single(await db.PaymentTransactions.ToListAsync());
    }
    [Fact] public async Task Webhook_GrantFailure_RollsBack()
    {
        var p = await Seed(); Remote(); gifts.Setup(x=>x.IssuePaymentGrantsAsync(It.IsAny<IEnumerable<PaymentItem>>(),It.IsAny<DateTime>(),It.IsAny<CancellationToken>())).ThrowsAsync(new InvalidOperationException("grant failed"));
        await Assert.ThrowsAsync<InvalidOperationException>(()=>Service.ProcessPayOsWebhookAsync(null!));
        db.ChangeTracker.Clear(); Assert.Equal("PENDING",(await db.Payments.FindAsync(p.PaymentId))!.Status); Assert.Empty(await db.PaymentTransactions.ToListAsync());
    }
}
