using MC_BE.Controllers.EnrollmentPayment;
using MC_BE.Core.DTOs;
using MC_BE.Shared.Services.Interfaces;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Moq;
using Xunit;

namespace MC_BE.Tests.Features.Cart;

public class CartControllerTests
{
    private readonly Mock<ICurrentUserService> user = new();
    private readonly Mock<IPaymentService> payment = new();
    private readonly Mock<IEnrollmentService> enrollment = new();
    public CartControllerTests() => user.Setup(x=>x.GetUserId()).Returns("7");
    private PaymentController PaymentApi() => new(payment.Object,user.Object) { ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext() } };
    private EnrollmentController EnrollmentApi() => new(enrollment.Object,user.Object,null!);
    [Theory] [InlineData("")] [InlineData("abc")]
    public async Task Checkout_InvalidIdentity(string id) { user.Setup(x=>x.GetUserId()).Returns(id); var r=await PaymentApi().CreateCartPayment(new CreateCartPaymentRequest { EnrollmentIds=new(){1} }); Assert.IsType<UnauthorizedObjectResult>(r.Result); payment.VerifyNoOtherCalls(); }
    [Theory] [InlineData(true)] [InlineData(false)]
    public async Task Checkout_Empty(bool isNull) { var r=await PaymentApi().CreateCartPayment(new CreateCartPaymentRequest { EnrollmentIds=isNull?null!:new() }); Assert.IsType<BadRequestObjectResult>(r.Result); payment.VerifyNoOtherCalls(); }
    [Theory] [InlineData(true)] [InlineData(false)]
    public async Task Checkout_DelegatesAndMapsResult(bool success) { var ids=new List<int>{1,2}; var response=success?ApiResponse<CreatePaymentResponseDto>.SuccessResponse(new CreatePaymentResponseDto()):ApiResponse<CreatePaymentResponseDto>.FailureResponse("invalid"); payment.Setup(x=>x.CreateCartPaymentAsync(7,ids,"127.0.0.1")).ReturnsAsync(response); var r=await PaymentApi().CreateCartPayment(new CreateCartPaymentRequest { EnrollmentIds=ids }); if(success) Assert.Same(response,Assert.IsType<OkObjectResult>(r.Result).Value); else Assert.Same(response,Assert.IsType<BadRequestObjectResult>(r.Result).Value); user.Verify(x=>x.RequireLearner(),Times.Once); payment.Verify(x=>x.CreateCartPaymentAsync(7,ids,"127.0.0.1"),Times.Once); }
    [Theory] [InlineData(true)] [InlineData(false)]
    public async Task Add_MapsResult(bool success) { var response=success?ApiResponse<EnrollmentDto>.SuccessResponse(new EnrollmentDto()):ApiResponse<EnrollmentDto>.FailureResponse("invalid"); enrollment.Setup(x=>x.EnrollCourseAsync(7,1)).ReturnsAsync(response); var r=await EnrollmentApi().EnrollCourse(1); if(success) Assert.Same(response,Assert.IsType<OkObjectResult>(r.Result).Value); else Assert.Same(response,Assert.IsType<BadRequestObjectResult>(r.Result).Value); user.Verify(x=>x.RequireLearner(),Times.Once); enrollment.Verify(x=>x.EnrollCourseAsync(7,1),Times.Once); }
    [Fact] public async Task List_Delegates() { var response=ApiResponse<List<EnrollmentDto>>.SuccessResponse(new()); enrollment.Setup(x=>x.GetMyEnrollmentsAsync(7)).ReturnsAsync(response); var r=await EnrollmentApi().GetMyEnrollments(); Assert.Same(response,Assert.IsType<OkObjectResult>(r.Result).Value); user.Verify(x=>x.RequireLearner(),Times.Once); }
    [Theory] [InlineData(true)] [InlineData(false)]
    public async Task Remove_MapsResult(bool success) { var response=success?ApiResponse<bool>.SuccessResponse(true):ApiResponse<bool>.FailureResponse("invalid"); enrollment.Setup(x=>x.CancelPendingEnrollmentAsync(7,1)).ReturnsAsync(response); var r=await EnrollmentApi().CancelPendingEnrollment(1); if(success) Assert.Same(response,Assert.IsType<OkObjectResult>(r.Result).Value); else Assert.Same(response,Assert.IsType<BadRequestObjectResult>(r.Result).Value); user.Verify(x=>x.RequireLearner(),Times.Once); enrollment.Verify(x=>x.CancelPendingEnrollmentAsync(7,1),Times.Once); }
    [Fact] public async Task Checkout_RoleDeniedDoesNotCallService() { user.Setup(x=>x.RequireLearner()).Throws(new UnauthorizedAccessException()); await Assert.ThrowsAsync<UnauthorizedAccessException>(()=>PaymentApi().CreateCartPayment(new CreateCartPaymentRequest { EnrollmentIds=new(){1} })); payment.VerifyNoOtherCalls(); }
}
