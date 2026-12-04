using MC_BE.Core.DTOs;
using Moq;
namespace MC_BE.Tests.Features.Cart;
public class CartCheckoutTests : CartFixture
{
    [Fact] public async Task NullCart_Rejects() { Assert.False((await Checkout.CreateCartPaymentAsync(1,null!,"ip")).Success); Assert.Empty(Db.Payments); }
    [Fact] public async Task EmptyCart_Rejects() { Assert.False((await Pay()).Success); Assert.Empty(Db.Payments); }
    [Theory][InlineData(0)][InlineData(-1)][InlineData(999)][InlineData(13)]
    public async Task InvalidOnly_Rejects(int id) { Assert.False((await Pay(id)).Success); Assert.Empty(Db.Payments); }
    [Theory][InlineData(999)][InlineData(13)]
    public async Task MixedInvalidCart_IsRejectedEntirely(int id) { Assert.False((await Pay(11,id)).Success); Assert.Empty(Db.Payments); Gateway.Verify(x=>x.CreatePaymentLinkAsync(It.IsAny<MC_BE.Core.Entities.Payment>()),Times.Never); }
    [Theory][InlineData("ACTIVE")][InlineData("COMPLETED")][InlineData("CANCELLED")][InlineData("REFUNDED")]
    public async Task InvalidEnrollmentStatus_Rejects(string status) { Status(12,status); Assert.False((await Pay(11,12)).Success); Assert.Empty(Db.Payments); }
    [Theory][InlineData("DRAFT",100,false)][InlineData("PUBLISHED",0,false)][InlineData("PUBLISHED",-1,false)][InlineData("PUBLISHED",100,true)][InlineData("PUBLISHED",1.5,false)]
    public async Task InvalidCourse_RejectsWholeCart(string status,double price,bool free) { Catalog.Setup(x=>x.GetCourseByIdAsync(22)).ReturnsAsync(new CoursePaymentDto{Status=status,Price=(decimal)price,IsFree=free}); Assert.False((await Pay(11,12)).Success); Assert.Empty(Db.Payments); }
    [Fact] public async Task MissingCourse_Rejects() { Catalog.Setup(x=>x.GetCourseByIdAsync(22)).ReturnsAsync((CoursePaymentDto?)null); Assert.False((await Pay(11,12)).Success); Assert.Empty(Db.Payments); }
    [Fact] public async Task Checkout_DeduplicatesAndPersistsExactAmounts() { var r=await Pay(11,12,11,0,-1); Assert.True(r.Success); var p=Assert.Single(Db.Payments); Assert.Equal(250000m,p.Amount); Assert.Equal("PENDING",p.Status); Assert.Equal("VND",p.Currency); Assert.Equal("PAYOS",p.PaymentMethod); Assert.Equal(1,p.LearnerId); Assert.Equal(2,p.Items.Count); Assert.Equal(100000m,p.Items.Single(i=>i.EnrollmentId==11).Amount); Assert.Equal(150000m,p.Items.Single(i=>i.EnrollmentId==12).Amount); Assert.Equal(21,p.Items.Single(i=>i.EnrollmentId==11).CourseId); Assert.Equal(22,p.Items.Single(i=>i.EnrollmentId==12).CourseId); Assert.Equal(p.PaymentId,r.Data!.PaymentId); Assert.Equal(p.Amount,r.Data.Amount); Assert.Equal("https://example.test/checkout",r.Data.PaymentUrl); Assert.All(Db.Enrollments.Where(e=>e.LearnerId==1),e=>Assert.Equal("PENDING_PAYMENT",e.Status)); Gateway.Verify(x=>x.CreatePaymentLinkAsync(It.IsAny<MC_BE.Core.Entities.Payment>()),Times.Once); }
    [Fact] public async Task ExpiredEnrollment_CanRepurchase() { Status(11,"EXPIRED"); SeedPayment("SUCCESS",11); Assert.True((await Pay(11,12)).Success); Assert.Equal(2,Db.Payments.Count()); }
    [Fact] public async Task PreviouslyPaid_Rejects() { SeedPayment("SUCCESS",11); Assert.False((await Pay(11,12)).Success); Assert.Single(Db.Payments); }
    [Fact] public async Task Overflow_Rejects() { Catalog.Setup(x=>x.GetCourseByIdAsync(It.IsAny<int>())).ReturnsAsync(new CoursePaymentDto{Status="PUBLISHED",Price=int.MaxValue}); Assert.False((await Pay(11,12)).Success); Assert.Empty(Db.Payments); }
    [Theory][InlineData(false)][InlineData(true)] public async Task GatewayFailure_RetainsPendingOrder(bool throws) { var s=Gateway.Setup(x=>x.CreatePaymentLinkAsync(It.IsAny<MC_BE.Core.Entities.Payment>())); if(throws)s.ThrowsAsync(new InvalidOperationException()); else s.ReturnsAsync(new PayOsCreateResultDto()); Assert.False((await Pay(11,12)).Success); Assert.Equal("PENDING",Assert.Single(Db.Payments).Status); Assert.Equal(2,Db.PaymentItems.Count()); }
    [Theory][InlineData(false,true)][InlineData(true,false)][InlineData(true,true)] public async Task ActiveGift_RequiresBothConditions(bool only,bool target) { Status(11,"ACTIVE"); Gifts.Setup(x=>x.IsGiftOnlyAccessAsync(21,1,It.IsAny<DateTime>(),It.IsAny<CancellationToken>())).ReturnsAsync(only); Gifts.Setup(x=>x.IsGiftCourseAsync(21,It.IsAny<CancellationToken>())).ReturnsAsync(target); Assert.Equal(only&&target,(await Pay(11)).Success); }
}
