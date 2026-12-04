using MC_BE.Controllers;
using MC_BE.Controllers.EnrollmentPayment;
using MC_BE.Core.DTOs;
using MC_BE.Shared.Services.Interfaces;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Moq;
using PayOS.Models.Webhooks;

namespace MC_BE.Tests.Features.Payment;
public class PaymentControllerTests
{
    private readonly Mock<IPaymentService> service = new();
    private readonly Mock<ICurrentUserService> user = new();
    private readonly Mock<IPayOsService> gateway = new();
    private PaymentController Controller => new(service.Object,user.Object) { ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext() } };
    public PaymentControllerTests() => user.Setup(x=>x.GetUserId()).Returns("1");
    [Fact] public async Task InvalidIdentity_AllLearnerEndpointsUnauthorized()
    {
        user.Setup(x=>x.GetUserId()).Returns("bad"); var c=Controller;
        Assert.IsType<UnauthorizedObjectResult>((await c.CreatePayment(new())).Result);
        Assert.IsType<UnauthorizedObjectResult>((await c.CreateCartPayment(new())).Result);
        Assert.IsType<UnauthorizedObjectResult>((await c.GetMyPaymentHistory(new())).Result);
        Assert.IsType<UnauthorizedObjectResult>((await c.GetMyPayment(1)).Result);
        Assert.IsType<UnauthorizedObjectResult>((await c.SyncMyPayment(1)).Result);
        service.VerifyNoOtherCalls();
    }
    [Theory][InlineData(true)][InlineData(false)]
    public async Task Create_MapsServiceResult(bool ok)
    {
        var req=new CreatePaymentRequest{EnrollmentId=11}; service.Setup(x=>x.CreatePaymentAsync(1,req,"127.0.0.1")).ReturnsAsync(new ApiResponse<CreatePaymentResponseDto>{Success=ok});
        Assert.Equal(ok?200:400,((ObjectResult)(await Controller.CreatePayment(req)).Result!).StatusCode); user.Verify(x=>x.RequireLearner(),Times.Once);
    }
    [Fact] public async Task EmptyCart_BadRequest() { Assert.IsType<BadRequestObjectResult>((await Controller.CreateCartPayment(new())).Result); service.VerifyNoOtherCalls(); }
    [Theory][InlineData(true)][InlineData(false)]
    public async Task Cart_MapsResult(bool ok) { var req=new CreateCartPaymentRequest{EnrollmentIds=new(){11}}; service.Setup(x=>x.CreateCartPaymentAsync(1,req.EnrollmentIds,"127.0.0.1")).ReturnsAsync(new ApiResponse<CreatePaymentResponseDto>{Success=ok}); Assert.Equal(ok?200:400,((ObjectResult)(await Controller.CreateCartPayment(req)).Result!).StatusCode); }
    [Theory][InlineData(true)][InlineData(false)]
    public async Task History_MapsResult(bool ok) { var f=new PaymentFilterRequest(); service.Setup(x=>x.GetMyPaymentHistoryAsync(1,f)).ReturnsAsync(new ApiResponse<PagedResult<PaymentDetailsDto>>{Success=ok}); Assert.Equal(ok?200:400,((ObjectResult)(await Controller.GetMyPaymentHistory(f)).Result!).StatusCode); }
    [Theory][InlineData(true)][InlineData(false)]
    public async Task DetailAndSync_MapResults(bool ok) { service.Setup(x=>x.GetMyPaymentAsync(1,11)).ReturnsAsync(new ApiResponse<PaymentDetailsDto>{Success=ok}); service.Setup(x=>x.SyncMyPaymentAsync(1,11)).ReturnsAsync(new ApiResponse<PaymentDetailsDto>{Success=ok}); Assert.Equal(ok?200:404,((ObjectResult)(await Controller.GetMyPayment(11)).Result!).StatusCode); Assert.Equal(ok?200:400,((ObjectResult)(await Controller.SyncMyPayment(11)).Result!).StatusCode); }
    [Theory][InlineData(true)][InlineData(false)]
    public async Task Webhook_MapsResult(bool ok) { service.Setup(x=>x.ProcessPayOsWebhookAsync(It.IsAny<Webhook>())).ReturnsAsync(ok); Assert.Equal(ok?200:400,((ObjectResult)await Controller.PayOsWebhook(null!)).StatusCode); }
    [Fact] public async Task Webhook_Exception_Returns500() { service.Setup(x=>x.ProcessPayOsWebhookAsync(It.IsAny<Webhook>())).ThrowsAsync(new Exception()); Assert.Equal(500,((ObjectResult)await Controller.PayOsWebhook(null!)).StatusCode); }
    [Theory][InlineData(true)][InlineData(false)]
    public async Task Confirm_RequiresAdminAndMapsResult(bool ok) { if(ok) gateway.Setup(x=>x.ConfirmWebhookAsync()).ReturnsAsync("https://example.test/webhook"); else gateway.Setup(x=>x.ConfirmWebhookAsync()).ThrowsAsync(new Exception()); Assert.Equal(ok?200:400,((ObjectResult)await Controller.ConfirmWebhook(gateway.Object)).StatusCode); user.Verify(x=>x.RequireAdmin(),Times.Once); }
    [Fact] public async Task Admin_InvalidIdentity_AllEndpointsUnauthorized() { user.Setup(x=>x.GetUserId()).Returns("bad"); var a=new AdminPaymentController(Mock.Of<IAdminPaymentService>(),user.Object,null!); Assert.IsType<UnauthorizedObjectResult>((await a.GetPayments(new())).Result); Assert.IsType<UnauthorizedObjectResult>((await a.GetPayment(1)).Result); Assert.IsType<UnauthorizedObjectResult>((await a.VerifyPayment(1)).Result); Assert.IsType<UnauthorizedObjectResult>((await a.GetPayOsInformation(1)).Result); }
    [Theory][InlineData(true)][InlineData(false)]
    public async Task Admin_DetailAndGateway_MapResults(bool ok) { var s=new Mock<IAdminPaymentService>(); s.Setup(x=>x.GetPaymentAsync(1,11)).ReturnsAsync(new ApiResponse<PaymentDetailsDto>{Success=ok}); s.Setup(x=>x.RetrievePayOsInformationAsync(1,11)).ReturnsAsync(new ApiResponse<PayOsQueryResultDto>{Success=ok}); var a=new AdminPaymentController(s.Object,user.Object,null!); Assert.Equal(ok?200:404,((ObjectResult)(await a.GetPayment(11)).Result!).StatusCode); Assert.Equal(ok?200:404,((ObjectResult)(await a.GetPayOsInformation(11)).Result!).StatusCode); }
    [Theory][InlineData(true)][InlineData(false)]
    public async Task Admin_Search_ReturnsServiceEnvelope(bool ok)
    {
        var mock=new Mock<IAdminPaymentService>(); var filter=new PaymentFilterRequest();
        var response=new ApiResponse<PagedResult<PaymentDetailsDto>>{Success=ok};
        mock.Setup(x=>x.SearchPaymentsAsync(1,filter)).ReturnsAsync(response);
        var controller=new AdminPaymentController(mock.Object,user.Object,null!);
        Assert.Same(response,Assert.IsType<OkObjectResult>((await controller.GetPayments(filter)).Result).Value);
    }
    [Fact] public async Task Admin_VerifyFailure_ReturnsNotFound()
    {
        var mock=new Mock<IAdminPaymentService>();
        mock.Setup(x=>x.VerifyPaymentAsync(1,11)).ReturnsAsync(new ApiResponse<VerifyPaymentResultDto>{Success=false});
        var controller=new AdminPaymentController(mock.Object,user.Object,null!);
        Assert.IsType<NotFoundObjectResult>((await controller.VerifyPayment(11)).Result);
    }
}
