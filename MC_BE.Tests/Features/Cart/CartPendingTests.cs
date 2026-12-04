using MC_BE.Core.DTOs;
using Moq;
namespace MC_BE.Tests.Features.Cart;
public class CartPendingTests : CartFixture
{
    private void Remote(bool ok=true,long code=123,int amount=250000,int paid=0,int remaining=250000,string? link=null) => Gateway.Setup(x=>x.GetPaymentInformationAsync(123)).ReturnsAsync(new PayOsQueryResultDto{RequestSucceeded=ok,OrderCode=code,Amount=amount,AmountPaid=paid,AmountRemaining=remaining,Status="PENDING",PaymentLinkId=link??"01234567-89ab-cdef-0123-456789abcdef"});
    [Fact] public async Task ExactCart_ResumesExistingLink() { var p=SeedPayment("PENDING",11,12); Remote(); var r=await Pay(12,11); Assert.True(r.Success); Assert.Equal(p.PaymentId,r.Data!.PaymentId); Assert.Equal("https://pay.payos.vn/web/0123456789abcdef0123456789abcdef",r.Data.PaymentUrl); Assert.Single(Db.Payments); Gateway.Verify(x=>x.CreatePaymentLinkAsync(It.IsAny<MC_BE.Core.Entities.Payment>()),Times.Never); }
    [Fact] public async Task ChangedCart_RejectsOverlap() { SeedPayment("PENDING",11,12); Remote(); Assert.False((await Pay(11)).Success); Assert.Single(Db.Payments); }
    [Theory][InlineData(false,123,250000,0,250000,"01234567-89ab-cdef-0123-456789abcdef")][InlineData(true,999,250000,0,250000,"01234567-89ab-cdef-0123-456789abcdef")][InlineData(true,123,1,0,1,"01234567-89ab-cdef-0123-456789abcdef")][InlineData(true,123,250000,1,249999,"01234567-89ab-cdef-0123-456789abcdef")][InlineData(true,123,250000,0,1,"01234567-89ab-cdef-0123-456789abcdef")][InlineData(true,123,250000,0,250000,"bad")]
    public async Task UnverifiedPending_RejectsWithoutNewOrder(bool ok,long code,int amount,int paid,int remaining,string link) { SeedPayment("PENDING",11,12); Remote(ok,code,amount,paid,remaining,link); Assert.False((await Pay(11,12)).Success); Assert.Single(Db.Payments); Gateway.Verify(x=>x.CreatePaymentLinkAsync(It.IsAny<MC_BE.Core.Entities.Payment>()),Times.Never); }
}
