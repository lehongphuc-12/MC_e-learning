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

namespace MC_BE.Tests.Features.EnrollmentModule;

public class EnrollmentServiceTests : IDisposable
{
    private readonly SmartMcDbContext db = new(new DbContextOptionsBuilder<SmartMcDbContext>()
        .UseInMemoryDatabase(Guid.NewGuid().ToString()).ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning)).Options);
    private readonly Mock<ICourseCatalogService> catalog = new();
    private readonly Mock<ICourseGiftAccessService> gift = new();
    private EnrollmentService EnrollmentSvc => new(db, catalog.Object, gift.Object);
    private void SeedCourse(int id, decimal price = 100000, string status = "PUBLISHED", bool free = false)
    {
        db.Courses.Add(new Course { CourseId = id, Title = $"Course {id}", Slug = $"course-{id}", InstructorId = 9 });
        db.SaveChanges();
        catalog.Setup(x => x.GetCourseByIdAsync(id)).ReturnsAsync(new CoursePaymentDto { CourseId = id, Title = $"Course {id}", Price = price, Status = status, IsFree = free });
    }
    private MC_BE.Core.Entities.Enrollment Item(int id = 1, int user = 7, int course = 1, string status = "PENDING_PAYMENT")
    {
        var e = new MC_BE.Core.Entities.Enrollment { EnrollmentId = id, LearnerId = user, CourseId = course, Status = status };
        db.Enrollments.Add(e); db.SaveChanges(); return e;
    }
    private void Gift(int id) { gift.Setup(x => x.IsGiftCourseAsync(id, It.IsAny<CancellationToken>())).ReturnsAsync(true); gift.Setup(x => x.IsGiftOnlyAccessAsync(id, 7, It.IsAny<DateTime>(), It.IsAny<CancellationToken>())).ReturnsAsync(true); }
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
    [Theory][InlineData("ACTIVE",null,true)][InlineData("ACTIVE",2,true)][InlineData("ACTIVE",-2,false)][InlineData("COMPLETED",null,false)][InlineData("PENDING_PAYMENT",null,false)][InlineData("REVOKED",null,false)]
    public async Task Access_StatusAndExpiry(string status,int? days,bool expected) { var e=Item(status:status); e.ExpiresAt=days.HasValue?DateTime.UtcNow.AddDays(days.Value):null; db.SaveChanges(); Assert.Equal(expected,await EnrollmentSvc.HasActiveAccessAsync(7,1)); if(status=="ACTIVE" && days<0) Assert.Equal("EXPIRED",e.Status); }
    [Fact] public async Task Access_Missing() => Assert.False(await EnrollmentSvc.HasActiveAccessAsync(7,1));
    [Fact] public async Task Access_LatestWins() { Item(status:"ACTIVE"); Item(2,status:"REVOKED"); Assert.False(await EnrollmentSvc.HasActiveAccessAsync(7,1)); }
    [Theory][InlineData(false,"REVOKED")][InlineData(true,"REFUNDED")]
    public async Task Revoke_UpdatesEnrollmentAndPayment(bool refund,string status) { var e=Item(status:"ACTIVE"); var p=new PaymentEntity { LearnerId=7,Amount=100,Status="PAID",PaymentMethod="PAYOS",MerchantTxnRef="123" }; p.Items.Add(new PaymentItem{EnrollmentId=e.EnrollmentId,CourseId=1,Amount=100}); db.Payments.Add(p); db.SaveChanges(); Assert.True((await EnrollmentSvc.RevokeEnrollmentByAdminAsync(1,new RevokeEnrollmentRequest{IsRefunded=refund,Reason="test"})).Success); Assert.Equal(status,e.Status); Assert.Equal(status,p.Status); Assert.True(e.ExpiresAt<=DateTime.UtcNow); }
    [Theory][InlineData("REVOKED")][InlineData("REFUNDED")] public async Task Revoke_AlreadyClosed(string status) { Item(status:status); Assert.False((await EnrollmentSvc.RevokeEnrollmentByAdminAsync(1,new RevokeEnrollmentRequest())).Success); }
    [Fact] public async Task Revoke_Missing() => Assert.False((await EnrollmentSvc.RevokeEnrollmentByAdminAsync(1,new RevokeEnrollmentRequest())).Success);
    [Fact] public async Task Revoke_WithoutPayment() { var e=Item(status:"ACTIVE"); Assert.True((await EnrollmentSvc.RevokeEnrollmentByAdminAsync(1,new RevokeEnrollmentRequest())).Success); Assert.Equal("REVOKED",e.Status); }
    [Fact] public async Task Cancel_OtherOwner() { Item(); Assert.False((await EnrollmentSvc.CancelPendingEnrollmentAsync(8,1)).Success); }
    [Theory][InlineData("PENDING",false)][InlineData("CANCELLED",true)] public async Task Cancel_PaymentGuard(string status,bool expected) { Item(); var p=new PaymentEntity{LearnerId=7,Amount=100,Status=status,PaymentMethod="PAYOS",MerchantTxnRef="123"}; p.Items.Add(new PaymentItem{EnrollmentId=1,CourseId=1,Amount=100}); db.Payments.Add(p); db.SaveChanges(); Assert.Equal(expected,(await EnrollmentSvc.CancelPendingEnrollmentAsync(7,1)).Success); }
    [Theory][InlineData(9,0)][InlineData(9,99)][InlineData(8,1)] public async Task Students_RejectInvalidOrForeign(int instructor,int course) { SeedCourse(1); Assert.False((await EnrollmentSvc.GetCourseStudentsAsync(instructor,course)).Success); Assert.False((await EnrollmentSvc.GetCourseStudentInsightsAsync(instructor,course)).Success); }
    [Fact] public async Task Students_Empty() { SeedCourse(1); Assert.Empty((await EnrollmentSvc.GetCourseStudentsAsync(9,1)).Data!); Assert.Empty((await EnrollmentSvc.GetCourseStudentInsightsAsync(9,1)).Data!); }
    [Fact] public async Task Students_OnlyActiveAndDeduplicated() { SeedCourse(1); db.Users.AddRange(new User{UserId=7,FullName="A",Email="a@test.local"},new User{UserId=8,FullName="B",Email="b@test.local"}); db.SaveChanges(); Item(status:"ACTIVE"); Item(2,status:"ACTIVE"); var expired=Item(3,user:8,status:"ACTIVE"); expired.ExpiresAt=DateTime.UtcNow.AddDays(-1); db.SaveChanges(); var row=Assert.Single((await EnrollmentSvc.GetCourseStudentsAsync(9,1)).Data!); Assert.Equal(2,row.EnrollmentId); Assert.Equal(7,row.UserId); }
    [Fact] public async Task Insights_ActiveWithoutAssessments() { SeedCourse(1); db.Users.Add(new User{UserId=7,FullName="A",Email="a@test.local"}); db.SaveChanges(); Item(status:"ACTIVE"); var row=Assert.Single((await EnrollmentSvc.GetCourseStudentInsightsAsync(9,1)).Data!); Assert.Equal(7,row.UserId); Assert.Empty(row.Assessments); Assert.Equal(0,row.AssessmentCount); }
    [Theory][InlineData("GIFT",true,true)][InlineData("DIRECT_PURCHASE",true,false)][InlineData("GIFT",false,false)] public async Task List_ManagedGrant(string source,bool active,bool canBuy) { Item(status:"ACTIVE"); db.CourseAccessGrants.Add(new CourseAccessGrant{LearnerId=7,CourseId=1,SourceType=source,Status=active?"ACTIVE":"REVOKED"}); db.SaveChanges(); var dto=Assert.Single((await EnrollmentSvc.GetMyEnrollmentsAsync(7)).Data!); Assert.Equal(active,dto.IsAccessGranted); Assert.Equal(canBuy,dto.CanPurchaseDirectly); }
    public void Dispose()=>db.Dispose();
}
