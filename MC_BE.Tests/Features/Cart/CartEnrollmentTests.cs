using MC_BE.Core.DTOs;
using Moq;
namespace MC_BE.Tests.Features.Cart;
public class CartEnrollmentTests : CartFixture
{
    [Theory][InlineData(0)][InlineData(-1)][InlineData(999)] public async Task Add_InvalidCourse_Rejects(int id) { Assert.False((await Enrollment.EnrollCourseAsync(1,id)).Success); Assert.Equal(3,Db.Enrollments.Count()); }
    [Fact] public async Task Add_MissingCatalog_Rejects() { Catalog.Setup(x=>x.GetCourseByIdAsync(24)).ReturnsAsync((CoursePaymentDto?)null); Assert.False((await Enrollment.EnrollCourseAsync(1,24)).Success); }
    [Fact] public async Task Add_Unpublished_Rejects() { Catalog.Setup(x=>x.GetCourseByIdAsync(24)).ReturnsAsync(new CoursePaymentDto{Status="DRAFT"}); Assert.False((await Enrollment.EnrollCourseAsync(1,24)).Success); }
    [Theory][InlineData(false,"PENDING_PAYMENT")][InlineData(true,"ACTIVE")] public async Task Add_NewCourse_SetsCorrectStatus(bool free,string expected) { Catalog.Setup(x=>x.GetCourseByIdAsync(24)).ReturnsAsync(new CoursePaymentDto{Status="PUBLISHED",IsFree=free}); var r=await Enrollment.EnrollCourseAsync(1,24); Assert.True(r.Success); Assert.Equal(expected,r.Data!.Status); Assert.Equal(free,r.Data.EnrolledAt.HasValue); Assert.Null(r.Data.ExpiresAt); Assert.Equal(4,Db.Enrollments.Count()); }
    [Theory][InlineData("PENDING_PAYMENT")][InlineData("EXPIRED")] public async Task Add_Existing_ReusesEnrollment(string status) { Status(11,status); var r=await Enrollment.EnrollCourseAsync(1,21); Assert.True(r.Success); Assert.Equal(11,r.Data!.EnrollmentId); Assert.Equal(3,Db.Enrollments.Count()); }
    [Theory][InlineData("ACTIVE")][InlineData("COMPLETED")] public async Task Add_AlreadyOwned_Rejects(string status) { Status(11,status); Assert.False((await Enrollment.EnrollCourseAsync(1,21)).Success); }
    [Fact] public async Task Add_Cancelled_CreatesNewEnrollment() { Status(11,"CANCELLED"); var r=await Enrollment.EnrollCourseAsync(1,21); Assert.True(r.Success); Assert.NotEqual(11,r.Data!.EnrollmentId); }
    [Fact] public async Task List_OnlyCurrentLearner() { var r=await Enrollment.GetMyEnrollmentsAsync(1); Assert.True(r.Success); Assert.Equal(new[]{11,12},r.Data!.Select(e=>e.EnrollmentId).OrderBy(x=>x).ToArray()); Assert.All(r.Data,e=>Assert.False(e.IsAccessGranted)); }
    [Fact] public async Task List_NoEnrollments_ReturnsEmpty() { Assert.Empty((await Enrollment.GetMyEnrollmentsAsync(999)).Data!); }
    [Fact] public async Task List_ExpiredActive_UpdatesStatus() { var e=Db.Enrollments.Find(11)!; e.Status="ACTIVE"; e.ExpiresAt=DateTime.UtcNow.AddDays(-1); Db.SaveChanges(); var r=await Enrollment.GetMyEnrollmentsAsync(1); Assert.Equal("EXPIRED",r.Data!.Single(x=>x.EnrollmentId==11).Status); Assert.Equal("EXPIRED",e.Status); }
    [Theory][InlineData(999)][InlineData(13)] public async Task Remove_MissingOrOtherOwner_Rejects(int id) { Assert.False((await Enrollment.CancelPendingEnrollmentAsync(1,id)).Success); }
    [Theory][InlineData("ACTIVE")][InlineData("CANCELLED")][InlineData("EXPIRED")][InlineData("COMPLETED")] public async Task Remove_InvalidStatus_Rejects(string status) { Status(11,status); Assert.False((await Enrollment.CancelPendingEnrollmentAsync(1,11)).Success); Assert.Equal(status,Db.Enrollments.Find(11)!.Status); }
    [Fact] public async Task Remove_PendingPaymentLink_Rejects() { SeedPayment("PENDING",11,12); Assert.False((await Enrollment.CancelPendingEnrollmentAsync(1,11)).Success); Assert.Equal("PENDING_PAYMENT",Db.Enrollments.Find(11)!.Status); }
    [Fact] public async Task Remove_NoLivePayment_CancelsOnlySelected() { var r=await Enrollment.CancelPendingEnrollmentAsync(1,11); Assert.True(r.Success); Assert.True(r.Data); Assert.Equal("CANCELLED",Db.Enrollments.Find(11)!.Status); Assert.Equal("PENDING_PAYMENT",Db.Enrollments.Find(12)!.Status); }
    [Fact] public async Task Remove_CancelledPayment_AllowsRemoval() { SeedPayment("CANCELLED",11); Assert.True((await Enrollment.CancelPendingEnrollmentAsync(1,11)).Success); }
}
