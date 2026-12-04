using PaymentEntity = MC_BE.Core.Entities.Payment;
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
using Xunit;

namespace MC_BE.Tests.Features.Cart;

public class CartTests : IDisposable
{
    private readonly SmartMcDbContext db = new(new DbContextOptionsBuilder<SmartMcDbContext>()
        .UseInMemoryDatabase(Guid.NewGuid().ToString()).ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning)).Options);
    private readonly Mock<ICourseCatalogService> catalog = new();
    private readonly Mock<ICourseGiftAccessService> gift = new();
    private readonly Mock<IPayOsService> payos = new();
    private EnrollmentService EnrollmentSvc => new(db, catalog.Object, gift.Object);
    private PaymentService Checkout => new(db, payos.Object, catalog.Object, NullLogger<PaymentService>.Instance, gift.Object, Mock.Of<IPayOsTransactionRecorder>());
    public CartTests()
    {
        db.Users.Add(new User { UserId = 7, FullName = "Learner", Email = "cart@example.test" });
        db.SaveChanges();
    }
    private void SeedCourse(int id, decimal price = 100000, string status = "PUBLISHED", bool free = false)
    {
        db.Courses.Add(new Course { CourseId = id, Title = $"Course {id}", Slug = $"course-{id}", InstructorId = 9 });
        db.SaveChanges();
        catalog.Setup(x => x.GetCourseByIdAsync(id)).ReturnsAsync(new CoursePaymentDto { CourseId = id, Title = $"Course {id}", Price = price, Status = status, IsFree = free });
    }
    private Enrollment Item(int id = 1, int user = 7, int course = 1, string status = "PENDING_PAYMENT")
    {
        var e = new Enrollment { EnrollmentId = id, LearnerId = user, CourseId = course, Status = status };
        db.Enrollments.Add(e); db.SaveChanges(); return e;
    }
    private PaymentEntity Old(string status = "PENDING", string method = "PAYOS", params int[] ids)
    {
        var p = new PaymentEntity { LearnerId = 7, Amount = ids.Length * 100000, Status = status, PaymentMethod = method, MerchantTxnRef = "12345", ExpiresAt = DateTime.UtcNow.AddMinutes(15) };
        foreach(var id in ids) p.Items.Add(new PaymentItem { EnrollmentId = id, CourseId = id, Amount = 100000 });
        db.Payments.Add(p); db.SaveChanges(); return p;
    }
    private void Link() => payos.Setup(x => x.CreatePaymentLinkAsync(It.IsAny<PaymentEntity>())).ReturnsAsync(new PayOsCreateResultDto { CheckoutUrl = "https://pay.payos.vn/web/test" });
    private void Gift(int id) { gift.Setup(x => x.IsGiftCourseAsync(id, It.IsAny<CancellationToken>())).ReturnsAsync(true); gift.Setup(x => x.IsGiftOnlyAccessAsync(id, 7, It.IsAny<DateTime>(), It.IsAny<CancellationToken>())).ReturnsAsync(true); }
    private Task<ApiResponse<CreatePaymentResponseDto>> Buy(params int[] ids) => Checkout.CreateCartPaymentAsync(7, ids, "127.0.0.1");
    private void NoLink() => payos.Verify(x => x.CreatePaymentLinkAsync(It.IsAny<PaymentEntity>()), Times.Never);
    [Theory] [InlineData(0)] [InlineData(-1)] [InlineData(99)]
    public async Task Add_InvalidOrMissingCourse(int id) { Assert.False((await EnrollmentSvc.EnrollCourseAsync(7,id)).Success); Assert.Empty(db.Enrollments); }
    [Fact] public async Task Add_CatalogMissing() { SeedCourse(1); catalog.Setup(x=>x.GetCourseByIdAsync(1)).ReturnsAsync((CoursePaymentDto?)null); Assert.False((await EnrollmentSvc.EnrollCourseAsync(7,1)).Success); Assert.Empty(db.Enrollments); }
    [Theory] [InlineData("DRAFT")] [InlineData("ARCHIVED")]
    public async Task Add_NotPublished(string status) { SeedCourse(1,status:status); Assert.False((await EnrollmentSvc.EnrollCourseAsync(7,1)).Success); Assert.Empty(db.Enrollments); }
    [Theory] [InlineData(false,"PENDING_PAYMENT")] [InlineData(true,"ACTIVE")]
    public async Task Add_New(bool free,string status) { SeedCourse(1,free:free); var r=await EnrollmentSvc.EnrollCourseAsync(7,1); Assert.True(r.Success); var e=Assert.Single(db.Enrollments); Assert.Equal(status,e.Status); Assert.Equal(7,e.LearnerId); Assert.Equal(free,e.EnrolledAt.HasValue); Assert.Null(e.ExpiresAt); }
    [Theory] [InlineData("PENDING_PAYMENT")] [InlineData("EXPIRED")]
    public async Task Add_ReusesExisting(string status) { SeedCourse(1); var e=Item(status:status); var r=await EnrollmentSvc.EnrollCourseAsync(7,1); Assert.True(r.Success); Assert.Equal(e.EnrollmentId,r.Data!.EnrollmentId); Assert.Single(db.Enrollments); }
    [Theory] [InlineData("ACTIVE")] [InlineData("COMPLETED")]
    public async Task Add_AlreadyOwned(string status) { SeedCourse(1); Item(status:status); Assert.False((await EnrollmentSvc.EnrollCourseAsync(7,1)).Success); Assert.Single(db.Enrollments); }
    [Fact] public async Task Add_ExpiredAccessReused() { SeedCourse(1); var e=Item(status:"ACTIVE"); e.ExpiresAt=DateTime.UtcNow.AddDays(-1); db.SaveChanges(); Assert.True((await EnrollmentSvc.EnrollCourseAsync(7,1)).Success); Assert.Equal("EXPIRED",e.Status); Assert.Single(db.Enrollments); }
    [Fact] public async Task Add_GiftCanPurchase() { SeedCourse(1); Item(status:"ACTIVE"); Gift(1); var r=await EnrollmentSvc.EnrollCourseAsync(7,1); Assert.True(r.Success); Assert.True(r.Data!.CanPurchaseDirectly); }
    [Fact] public async Task Add_AfterCancellationCreatesNew() { SeedCourse(1); Item(status:"CANCELLED"); Assert.True((await EnrollmentSvc.EnrollCourseAsync(7,1)).Success); Assert.Equal(2,db.Enrollments.Count()); }
    [Fact] public async Task List_Empty() { Assert.Empty((await EnrollmentSvc.GetMyEnrollmentsAsync(7)).Data!); }
    [Fact] public async Task List_IsolatedAndNewestFirst() { var a=Item(); a.CreatedAt=DateTime.UtcNow.AddDays(-2); Item(2,course:2); Item(3,user:8); db.SaveChanges(); var r=await EnrollmentSvc.GetMyEnrollmentsAsync(7); Assert.True(r.Success); Assert.Equal(new[]{2,1},r.Data!.Select(x=>x.EnrollmentId)); }
    [Fact] public async Task List_ExpiresOldAccess() { var e=Item(status:"ACTIVE"); e.ExpiresAt=DateTime.UtcNow.AddDays(-1); db.SaveChanges(); var r=await EnrollmentSvc.GetMyEnrollmentsAsync(7); Assert.Equal("EXPIRED",Assert.Single(r.Data!).Status); Assert.False(r.Data![0].IsAccessGranted); Assert.Equal("EXPIRED",e.Status); }
    [Fact] public async Task Remove_Pending() { var e=Item(); Assert.True((await EnrollmentSvc.CancelPendingEnrollmentAsync(7,1)).Success); Assert.Equal("CANCELLED",e.Status); }
    [Theory] [InlineData("ACTIVE")] [InlineData("COMPLETED")] [InlineData("CANCELLED")] [InlineData("EXPIRED")]
    public async Task Remove_InvalidStatus(string status) { var e=Item(status:status); Assert.False((await EnrollmentSvc.CancelPendingEnrollmentAsync(7,1)).Success); Assert.Equal(status,e.Status); }
    [Fact] public async Task Remove_OtherUserOrMissing() { var e=Item(user:8); Assert.False((await EnrollmentSvc.CancelPendingEnrollmentAsync(7,1)).Success); Assert.False((await EnrollmentSvc.CancelPendingEnrollmentAsync(7,99)).Success); Assert.Equal("PENDING_PAYMENT",e.Status); }
    [Fact] public async Task Remove_LiveCheckoutBlocked() { var e=Item(); Old("PENDING","PAYOS",1); Assert.False((await EnrollmentSvc.CancelPendingEnrollmentAsync(7,1)).Success); Assert.Equal("PENDING_PAYMENT",e.Status); }
    [Theory] [InlineData("FAILED")] [InlineData("CANCELLED")] [InlineData("EXPIRED")]
    public async Task Remove_TerminalCheckoutAllowed(string status) { var e=Item(); Old(status,"PAYOS",1); Assert.True((await EnrollmentSvc.CancelPendingEnrollmentAsync(7,1)).Success); Assert.Equal("CANCELLED",e.Status); }
    [Fact] public async Task Buy_EmptyOrInvalid() { Assert.False((await Buy()).Success); Assert.False((await Buy(0,-1)).Success); Assert.False((await Checkout.CreateCartPaymentAsync(7,null!,"ip")).Success); NoLink(); }
    [Fact] public async Task Buy_MissingItem() { Item(); Assert.False((await Buy(1,99)).Success); NoLink(); }
    [Fact] public async Task Buy_ForeignItem() { Item(user:8); Assert.False((await Buy(1)).Success); NoLink(); }
    [Theory] [InlineData("ACTIVE")] [InlineData("COMPLETED")] [InlineData("CANCELLED")]
    public async Task Buy_InvalidStatus(string status) { Item(status:status); Assert.False((await Buy(1)).Success); NoLink(); }
    [Fact] public async Task Buy_MissingCatalog() { Item(); Assert.False((await Buy(1)).Success); NoLink(); }
    [Theory] [InlineData(0,false,"PUBLISHED")] [InlineData(-1,false,"PUBLISHED")] [InlineData(100,true,"PUBLISHED")] [InlineData(100,false,"DRAFT")] [InlineData(100.5,false,"PUBLISHED")] [InlineData(2147483648d,false,"PUBLISHED")]
    public async Task Buy_InvalidPriceOrStatus(double price,bool free,string status) { SeedCourse(1,(decimal)price,status,free); Item(); Assert.False((await Buy(1)).Success); Assert.Empty(db.Payments); NoLink(); }
    [Fact] public async Task Buy_TotalAndDeduplication() { SeedCourse(1); SeedCourse(2,250000); Item(); Item(2,course:2); Link(); var r=await Buy(1,2,1,0); Assert.True(r.Success); var p=Assert.Single(db.Payments); Assert.Equal(350000m,p.Amount); Assert.Equal(350000m,r.Data!.Amount); Assert.Equal("PENDING",p.Status); Assert.Equal("VND",p.Currency); Assert.Equal(2,p.Items.Count); Assert.Equal(new[]{100000m,250000m},p.Items.OrderBy(x=>x.EnrollmentId).Select(x=>x.Amount)); Assert.All(db.Enrollments,e=>Assert.Equal("PENDING_PAYMENT",e.Status)); payos.Verify(x=>x.CreatePaymentLinkAsync(It.IsAny<PaymentEntity>()),Times.Once); }
    [Fact] public async Task Buy_AlreadyPaidBlocked() { SeedCourse(1); Item(); Old("SUCCESS","PAYOS",1); Assert.False((await Buy(1)).Success); Assert.Single(db.Payments); NoLink(); }
    [Fact] public async Task Buy_ExpiredCanRepurchase() { SeedCourse(1); Item(status:"EXPIRED"); Old("SUCCESS","PAYOS",1); Link(); Assert.True((await Buy(1)).Success); Assert.Equal(2,db.Payments.Count()); }
    [Fact] public async Task Buy_GiftCanPurchase() { SeedCourse(1); Item(status:"ACTIVE"); Gift(1); Link(); Assert.True((await Buy(1)).Success); Assert.Single(db.Payments); }
    [Theory] [InlineData(false)] [InlineData(true)]
    public async Task Buy_LinkFailureRetainsPending(bool throws) { SeedCourse(1); Item(); if(throws) payos.Setup(x=>x.CreatePaymentLinkAsync(It.IsAny<PaymentEntity>())).ThrowsAsync(new Exception("offline")); else payos.Setup(x=>x.CreatePaymentLinkAsync(It.IsAny<PaymentEntity>())).ReturnsAsync(new PayOsCreateResultDto()); Assert.False((await Buy(1)).Success); Assert.Equal("PENDING",Assert.Single(db.Payments).Status); }
    [Fact] public async Task Buy_ReconciliationUnavailable() { SeedCourse(1); Item(); Old("PENDING","PAYOS",1); payos.Setup(x=>x.GetPaymentInformationAsync(12345)).ReturnsAsync(new PayOsQueryResultDto()); Assert.False((await Buy(1)).Success); Assert.Single(db.Payments); NoLink(); }
    [Theory] [InlineData(false)] [InlineData(true)]
    public async Task Buy_ResumeOrRejectPartialPayment(bool partial) { SeedCourse(1); Item(); var p=Old("PENDING","PAYOS",1); var link=Guid.NewGuid(); payos.Setup(x=>x.GetPaymentInformationAsync(12345)).ReturnsAsync(new PayOsQueryResultDto { RequestSucceeded=true, OrderCode=12345, Amount=100000, AmountPaid=partial?1:0, AmountRemaining=partial?99999:100000, Status="PENDING", PaymentLinkId=link.ToString() }); var r=await Buy(1); Assert.Equal(!partial,r.Success); if(!partial) { Assert.Equal(p.PaymentId,r.Data!.PaymentId); Assert.Equal("https://pay.payos.vn/web/"+link.ToString("N"),r.Data.PaymentUrl); } Assert.Single(db.Payments); NoLink(); }
    [Fact] public async Task Buy_ChangedCartBlocked() { SeedCourse(1); SeedCourse(2); Item(); Item(2,course:2); Old("PENDING","PAYOS",1); payos.Setup(x=>x.GetPaymentInformationAsync(12345)).ReturnsAsync(new PayOsQueryResultDto { RequestSucceeded=true,OrderCode=12345,Amount=100000,Status="PENDING",AmountRemaining=100000 }); Assert.False((await Buy(1,2)).Success); Assert.Single(db.Payments); NoLink(); }
    public void Dispose()=>db.Dispose();
}
