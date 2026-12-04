using MC_BE.Core.DTOs;
using MC_BE.Core.Entities;
using MC_BE.Features.Courses.Services.Interfaces;
using MC_BE.Shared.Data;
using MC_BE.Shared.Services;
using MC_BE.Shared.Services.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using PayOS.Models.Webhooks;

namespace MC_BE.Tests.Features.Payment;

public class PaymentServiceTests : IDisposable
{
    private readonly SmartMcDbContext db = new(new DbContextOptionsBuilder<SmartMcDbContext>().UseInMemoryDatabase(Guid.NewGuid().ToString()).ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning)).Options);
    private readonly Mock<IPayOsService> gateway = new();
    private readonly Mock<ICourseCatalogService> catalog = new();
    private readonly Mock<ICourseGiftAccessService> gifts = new();
    private readonly Mock<IPayOsTransactionRecorder> recorder = new();
    private PaymentService Service => new(db, gateway.Object, catalog.Object, NullLogger<PaymentService>.Instance, gifts.Object, recorder.Object);
    private AdminPaymentService Admin => new(db, gateway.Object, catalog.Object, gifts.Object, recorder.Object);
    public PaymentServiceTests()
    {
        db.Users.AddRange(new User { UserId = 1, FullName = "Learner One", Email = "one@example.test" }, new User { UserId = 2, FullName = "Learner Two", Email = "two@example.test" });
        db.Enrollments.AddRange(new Enrollment { EnrollmentId = 11, LearnerId = 1, CourseId = 21 }, new Enrollment { EnrollmentId = 12, LearnerId = 1, CourseId = 22 }, new Enrollment { EnrollmentId = 13, LearnerId = 2, CourseId = 23 });
        db.SaveChanges();
        catalog.Setup(x => x.GetCourseByIdAsync(It.IsAny<int>())).ReturnsAsync((int id) => new CoursePaymentDto { CourseId = id, Title = "Course", Status = "PUBLISHED", Price = 100000 });
        gateway.Setup(x => x.CreatePaymentLinkAsync(It.IsAny<MC_BE.Core.Entities.Payment>())).ReturnsAsync(new PayOsCreateResultDto { CheckoutUrl = "https://example.test/checkout" });
    }
    public void Dispose() => db.Dispose();
    private async Task<ApiResponse<CreatePaymentResponseDto>> Create(int id = 11) => await Service.CreatePaymentAsync(1, new CreatePaymentRequest { EnrollmentId = id }, "127.0.0.1");
    private MC_BE.Core.Entities.Payment Seed(string status = "PENDING", string method = "PAYOS", string code = "123", int owner = 1)
    {
        var p = new MC_BE.Core.Entities.Payment { LearnerId = owner, Amount = 100000, Status = status, PaymentMethod = method, MerchantTxnRef = code, ExpiresAt = DateTime.UtcNow.AddMinutes(15) };
        db.Payments.Add(p); db.SaveChanges(); return p;
    }
    [Theory][InlineData(999)][InlineData(13)]
    public async Task Single_InvalidEnrollment_Rejects(int id) { Assert.False((await Create(id)).Success); Assert.Empty(db.Payments); }
    [Theory][InlineData("ACTIVE")][InlineData("CANCELLED")]
    public async Task Single_InvalidStatus_Rejects(string status) { db.Enrollments.Find(11)!.Status = status; db.SaveChanges(); Assert.False((await Create()).Success); }
    [Theory][InlineData("DRAFT",100,false)][InlineData("PUBLISHED",0,false)][InlineData("PUBLISHED",100,true)][InlineData("PUBLISHED",1.5,false)]
    public async Task InvalidCourse_RejectsBothCheckoutTypes(string status,double price,bool free)
    {
        catalog.Setup(x => x.GetCourseByIdAsync(21)).ReturnsAsync(new CoursePaymentDto { Status = status, Price = (decimal)price, IsFree = free });
        Assert.False((await Create()).Success); Assert.False((await Service.CreateCartPaymentAsync(1,new[]{11},"ip")).Success); Assert.Empty(db.Payments);
    }
    [Fact] public async Task MissingCourse_Rejects() { catalog.Setup(x => x.GetCourseByIdAsync(21)).ReturnsAsync((CoursePaymentDto?)null); Assert.False((await Create()).Success); Assert.False((await Service.CreateCartPaymentAsync(1,new[]{11},"ip")).Success); }
    [Theory][InlineData("PENDING_PAYMENT")][InlineData("EXPIRED")]
    public async Task Single_Valid_CreatesPendingPayment(string status)
    {
        db.Enrollments.Find(11)!.Status=status; db.SaveChanges(); var r=await Create(); Assert.True(r.Success); var p=Assert.Single(db.Payments); Assert.Equal(100000m,p.Amount); Assert.Equal("PENDING",p.Status); Assert.Equal(11,Assert.Single(db.PaymentItems).EnrollmentId); Assert.Equal(p.PaymentId,r.Data!.PaymentId);
    }
    [Theory][InlineData(false)][InlineData(true)]
    public async Task GatewayFailure_RetainsPending(bool throws)
    {
        var setup=gateway.Setup(x=>x.CreatePaymentLinkAsync(It.IsAny<MC_BE.Core.Entities.Payment>())); if(throws) setup.ThrowsAsync(new InvalidOperationException()); else setup.ReturnsAsync(new PayOsCreateResultDto());
        Assert.False((await Create()).Success); Assert.Equal("PENDING",Assert.Single(db.Payments).Status);
    }
    [Fact] public async Task Cart_DeduplicatesAndTotals() { var r=await Service.CreateCartPaymentAsync(1,new[]{11,12,11,0},"ip"); Assert.True(r.Success); Assert.Equal(200000m,Assert.Single(db.Payments).Amount); Assert.Equal(2,db.PaymentItems.Count()); }
    [Theory][InlineData(0)][InlineData(-1)][InlineData(999)][InlineData(13)]
    public async Task Cart_InvalidIds_Reject(int id) { Assert.False((await Service.CreateCartPaymentAsync(1,new[]{id},"ip")).Success); Assert.Empty(db.Payments); }
    [Fact] public async Task Cart_Empty_Rejects() { Assert.False((await Service.CreateCartPaymentAsync(1,Array.Empty<int>(),"ip")).Success); }
    [Fact] public async Task Cart_Overflow_Rejects() { catalog.Setup(x=>x.GetCourseByIdAsync(It.IsAny<int>())).ReturnsAsync(new CoursePaymentDto{Status="PUBLISHED",Price=int.MaxValue}); Assert.False((await Service.CreateCartPaymentAsync(1,new[]{11,12},"ip")).Success); }
    [Fact] public async Task Get_OwnerOnly() { var p=Seed(); Assert.True((await Service.GetMyPaymentAsync(1,p.PaymentId)).Success); Assert.False((await Service.GetMyPaymentAsync(2,p.PaymentId)).Success); Assert.False((await Service.GetMyPaymentAsync(1,999)).Success); }
    [Fact] public async Task History_FiltersOwnerStatusKeywordAndAmount() { Seed("SUCCESS",code:"123"); Seed(code:"456"); Seed("SUCCESS",code:"1234",owner:2); var r=await Service.GetMyPaymentHistoryAsync(1,new PaymentFilterRequest{Status=" success ",Keyword="123",MinAmount=100000,MaxAmount=100000}); Assert.True(r.Success); Assert.Equal("123",Assert.Single(r.Data!.Items).MerchantTxnRef); }
    [Fact] public async Task History_ClampsPagination() { Seed(); Seed(code:"456"); var r=await Service.GetMyPaymentHistoryAsync(1,new PaymentFilterRequest{Page=0,PageSize=1}); Assert.Equal(1,r.Data!.Page); Assert.Equal(2,r.Data.TotalPages); Assert.Single(r.Data.Items); }
    [Theory][InlineData("SUCCESS")][InlineData("REFUNDED")]
    public async Task Sync_FinalState_NoGateway(string status) { var p=Seed(status); Assert.True((await Service.SyncMyPaymentAsync(1,p.PaymentId)).Success); gateway.Verify(x=>x.GetPaymentInformationAsync(It.IsAny<long>()),Times.Never); }
    [Theory][InlineData("CASH","123")][InlineData("PAYOS","invalid")]
    public async Task Sync_InvalidMethodOrCode(string method,string code) { var p=Seed(method:method,code:code); Assert.False((await Service.SyncMyPaymentAsync(1,p.PaymentId)).Success); }
    [Fact] public async Task Sync_OwnerOnly() { var p=Seed(); Assert.False((await Service.SyncMyPaymentAsync(2,p.PaymentId)).Success); Assert.False((await Service.SyncMyPaymentAsync(1,999)).Success); }
    [Theory][InlineData(false,123,100000,"PENDING",0,100000)][InlineData(true,999,100000,"PENDING",0,100000)][InlineData(true,123,1,"PENDING",0,1)][InlineData(true,123,100000,"PAID",1,99999)]
    public async Task Sync_UnverifiedRemote_Rejects(bool ok,long code,int amount,string status,int paid,int remaining) { var p=Seed(); gateway.Setup(x=>x.GetPaymentInformationAsync(123)).ReturnsAsync(new PayOsQueryResultDto{RequestSucceeded=ok,OrderCode=code,Amount=amount,Status=status,AmountPaid=paid,AmountRemaining=remaining}); Assert.False((await Service.SyncMyPaymentAsync(1,p.PaymentId)).Success); Assert.Equal("PENDING",p.Status); }
    [Fact] public async Task Sync_Pending_RemainsPending() { var p=Seed(); gateway.Setup(x=>x.GetPaymentInformationAsync(123)).ReturnsAsync(new PayOsQueryResultDto{RequestSucceeded=true,OrderCode=123,Amount=100000,Status="PENDING",AmountRemaining=100000}); Assert.True((await Service.SyncMyPaymentAsync(1,p.PaymentId)).Success); Assert.Equal("PENDING",p.Status); }
    [Fact] public async Task Webhook_InvalidSignature_Rejects() { gateway.Setup(x=>x.VerifyWebhookAsync(It.IsAny<Webhook>())).ThrowsAsync(new InvalidOperationException()); Assert.False(await Service.ProcessPayOsWebhookAsync(null!)); }
    [Fact] public async Task Admin_SearchAcrossOwners() { Seed("SUCCESS"); Seed("SUCCESS",code:"456",owner:2); var r=await Admin.SearchPaymentsAsync(99,new PaymentFilterRequest{Status="SUCCESS"}); Assert.Equal(2,r.Data!.TotalItems); }
    [Fact] public async Task Admin_GetMissingAndExisting() { var p=Seed(); Assert.True((await Admin.GetPaymentAsync(99,p.PaymentId)).Success); Assert.False((await Admin.GetPaymentAsync(99,999)).Success); }
    [Theory][InlineData("CASH","123")][InlineData("PAYOS","bad")]
    public async Task Admin_InvalidMethodOrCode(string method,string code) { var p=Seed(method:method,code:code); Assert.False((await Admin.VerifyPaymentAsync(99,p.PaymentId)).Success); Assert.False((await Admin.RetrievePayOsInformationAsync(99,p.PaymentId)).Success); }
    [Fact] public async Task Admin_MissingPayment() { Assert.False((await Admin.VerifyPaymentAsync(99,999)).Success); Assert.False((await Admin.RetrievePayOsInformationAsync(99,999)).Success); }
    [Theory][InlineData(false)][InlineData(true)]
    public async Task Admin_RemoteQuery(bool ok) { var p=Seed(); gateway.Setup(x=>x.GetPaymentInformationAsync(123)).ReturnsAsync(new PayOsQueryResultDto{RequestSucceeded=ok,OrderCode=123,Amount=100000,Status="PENDING"}); Assert.Equal(ok,(await Admin.RetrievePayOsInformationAsync(99,p.PaymentId)).Success); Assert.Equal(ok,(await Admin.VerifyPaymentAsync(99,p.PaymentId)).Success); }
    [Fact] public async Task Recorder_BlankReference_AcceptsWithoutInsert() { var r=await new PayOsTransactionRecorder(db).RecordSuccessfulAsync(1,"  ",100,"00",null,true,DateTime.UtcNow); Assert.True(r.IsAccepted); Assert.Empty(db.Set<PaymentTransaction>()); }

    [Theory]
    [InlineData(999,100000,"00","PAYOS","PENDING",true)]
    [InlineData(123,100000,"00","CASH","PENDING",false)]
    [InlineData(123,999,"00","PAYOS","PENDING",false)]
    [InlineData(123,100000,"01","PAYOS","PENDING",true)]
    [InlineData(123,100000,"00","PAYOS","SUCCESS",true)]
    [InlineData(123,100000,"00","PAYOS","REFUNDED",true)]
    public async Task Webhook_EarlyExit(long order,int amount,string code,string method,string status,bool expected)
    {
        var p=Seed(status,method);
        gateway.Setup(x=>x.VerifyWebhookAsync(It.IsAny<Webhook>())).ReturnsAsync(new WebhookData{OrderCode=order,Amount=amount,Code=code});
        Assert.Equal(expected,await Service.ProcessPayOsWebhookAsync(null!));
        Assert.Equal(status,p.Status);
        gateway.Verify(x=>x.GetPaymentInformationAsync(It.IsAny<long>()),Times.Never);
        recorder.VerifyNoOtherCalls();
    }
    [Theory]
    [InlineData(false,123,100000,100000,0,"PAID")]
    [InlineData(true,999,100000,100000,0,"PAID")]
    [InlineData(true,123,999,999,0,"PAID")]
    [InlineData(true,123,100000,999,99001,"PAID")]
    [InlineData(true,123,100000,100000,1,"PAID")]
    [InlineData(true,123,100000,0,100000,"PENDING")]
    public async Task Webhook_RemoteMismatch_DoesNotActivate(bool ok,long order,int amount,int paid,int remaining,string status)
    {
        var p=Seed();
        gateway.Setup(x=>x.VerifyWebhookAsync(It.IsAny<Webhook>())).ReturnsAsync(new WebhookData{OrderCode=123,Amount=100000,Code="00"});
        gateway.Setup(x=>x.GetPaymentInformationAsync(123)).ReturnsAsync(new PayOsQueryResultDto{RequestSucceeded=ok,OrderCode=order,Amount=amount,AmountPaid=paid,AmountRemaining=remaining,Status=status});
        Assert.False(await Service.ProcessPayOsWebhookAsync(null!));
        Assert.Equal("PENDING",p.Status); recorder.VerifyNoOtherCalls();
    }
    [Fact] public async Task Checkout_ExistingPending_ReusesLink()
    {
        var first=await Create(); Assert.True(first.Success);
        var p=Assert.Single(db.Payments); var order=long.Parse(p.MerchantTxnRef);
        var link=Guid.NewGuid();
        gateway.Setup(x=>x.GetPaymentInformationAsync(order)).ReturnsAsync(new PayOsQueryResultDto{RequestSucceeded=true,OrderCode=order,Amount=p.Amount,AmountRemaining=p.Amount,Status="PENDING",PaymentLinkId=link.ToString()});
        var second=await Create(); Assert.True(second.Success); Assert.Equal(p.PaymentId,second.Data!.PaymentId);
        Assert.Equal("https://pay.payos.vn/web/"+link.ToString("N"),second.Data.PaymentUrl);
        Assert.Single(db.Payments); gateway.Verify(x=>x.CreatePaymentLinkAsync(It.IsAny<MC_BE.Core.Entities.Payment>()),Times.Once);
    }
    [Fact] public async Task Checkout_ExistingPending_UnverifiedBlocksNewOrder()
    {
        Assert.True((await Create()).Success); var p=Assert.Single(db.Payments);
        gateway.Setup(x=>x.GetPaymentInformationAsync(long.Parse(p.MerchantTxnRef))).ReturnsAsync(new PayOsQueryResultDto{RequestSucceeded=false});
        Assert.False((await Create()).Success); Assert.Single(db.Payments);
        gateway.Verify(x=>x.CreatePaymentLinkAsync(It.IsAny<MC_BE.Core.Entities.Payment>()),Times.Once);
    }
    [Fact] public async Task Admin_AmountMismatch_ReportsInvalid()
    {
        var p=Seed(); gateway.Setup(x=>x.GetPaymentInformationAsync(123)).ReturnsAsync(new PayOsQueryResultDto{RequestSucceeded=true,OrderCode=123,Amount=1,Status="PAID",AmountPaid=1});
        var result=await Admin.VerifyPaymentAsync(99,p.PaymentId); Assert.True(result.Success); Assert.False(result.Data!.Valid); Assert.False(result.Data.IsSuccess); Assert.NotEmpty(result.Data.Issues); Assert.Equal("PENDING",p.Status);
    }
    [Theory][InlineData(null)][InlineData("")][InlineData("   ")]
    public async Task Recorder_NoReference_NoWrite(string? reference)
    {
        var result=await new PayOsTransactionRecorder(db).RecordSuccessfulAsync(1,reference,100,"00",null,true,DateTime.UtcNow);
        Assert.True(result.IsAccepted); Assert.Empty(db.PaymentTransactions);
    }
    [Fact] public async Task Checkout_AlreadyPaid_Rejects()
    {
        var p=Seed("SUCCESS"); p.Items.Add(new PaymentItem{EnrollmentId=11,CourseId=21,Amount=100000}); db.SaveChanges();
        Assert.False((await Create()).Success); Assert.Single(db.Payments);
    }
    [Fact] public async Task Checkout_GiftOnlyActive_CanPurchase()
    {
        db.Enrollments.Find(11)!.Status="ACTIVE"; db.SaveChanges();
        gifts.Setup(x=>x.IsGiftOnlyAccessAsync(21,1,It.IsAny<DateTime>(),It.IsAny<CancellationToken>())).ReturnsAsync(true);
        gifts.Setup(x=>x.IsGiftCourseAsync(21,It.IsAny<CancellationToken>())).ReturnsAsync(true);
        Assert.True((await Create()).Success);
    }
    [Fact] public async Task Checkout_OverlappingCart_RejectsNewOrder()
    {
        Assert.True((await Create()).Success); var p=Assert.Single(db.Payments); var code=long.Parse(p.MerchantTxnRef);
        gateway.Setup(x=>x.GetPaymentInformationAsync(code)).ReturnsAsync(new PayOsQueryResultDto{RequestSucceeded=true,OrderCode=code,Amount=p.Amount,AmountRemaining=p.Amount,Status="PENDING",PaymentLinkId=Guid.NewGuid().ToString()});
        Assert.False((await Service.CreateCartPaymentAsync(1,new[]{11,12},"ip")).Success); Assert.Single(db.Payments);
    }
}
