using MC_BE.Core.DTOs;
using Moq;
namespace MC_BE.Tests.Features.Cart;
public class CartFlowTests : CartFixture
{
    [Fact] public async Task AddRemoveCheckout_OnlyRemainingCourseIsCharged()
    {
        var added=await Enrollment.EnrollCourseAsync(1,24);
        Assert.True(added.Success);
        Assert.True((await Enrollment.CancelPendingEnrollmentAsync(1,11)).Success);
        var list=await Enrollment.GetMyEnrollmentsAsync(1);
        var ids=list.Data!.Where(e=>e.Status=="PENDING_PAYMENT").Select(e=>e.EnrollmentId).ToArray();
        var result=await Pay(ids);
        Assert.True(result.Success);
        Assert.Equal(250000m,result.Data!.Amount);
        Assert.Equal(new[]{12,added.Data!.EnrollmentId}.OrderBy(x=>x).ToArray(),Db.PaymentItems.Select(i=>i.EnrollmentId).OrderBy(x=>x).ToArray());
    }
    [Fact] public async Task Checkout_Details_ContainsEveryPurchasedCourse()
    {
        var created=await Pay(11,12); Assert.True(created.Success);
        var details=await Checkout.GetMyPaymentAsync(1,created.Data!.PaymentId);
        Assert.True(details.Success); Assert.Equal(250000m,details.Data!.Amount);
        Assert.Equal(new[]{11,12},details.Data.Items.Select(i=>i.EnrollmentId).OrderBy(x=>x).ToArray());
        Assert.False((await Checkout.GetMyPaymentAsync(2,created.Data.PaymentId)).Success);
    }
}
