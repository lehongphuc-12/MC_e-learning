using MC_BE.Core.DTOs;
using MC_BE.Controllers.EnrollmentPayment;
using MC_BE.Features.Enrollment.Controllers;
using MC_BE.Features.Enrollment.DTO;
using MC_BE.Features.Enrollment.Services;
using MC_BE.Features.Admin.Services;
using MC_BE.Shared.Data;
using MC_BE.Shared.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using System.Security.Claims;
using Xunit;
namespace MC_BE.Tests.Features.EnrollmentModule;
public class ControllerTests : IDisposable
{
    private readonly SmartMcDbContext db=new(new DbContextOptionsBuilder<SmartMcDbContext>().UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);
    private readonly Mock<IEnrollmentService> svc=new(); private readonly Mock<ICurrentUserService> user=new(); private readonly Mock<ICourseAccessExtensionService> ext=new();
    private EnrollmentController Controller { get { user.Setup(x=>x.GetUserId()).Returns("7"); return new(svc.Object,user.Object,db); } }
    private CourseAccessExtensionController Extension => new(ext.Object,new AdminActivityLogger(db,NullLogger<AdminActivityLogger>.Instance)){ControllerContext=new ControllerContext{HttpContext=new DefaultHttpContext{User=new ClaimsPrincipal(new ClaimsIdentity(new[]{new Claim(ClaimTypes.NameIdentifier,"7")},"test"))}}};
    [Theory][InlineData(true)][InlineData(false)] public async Task Enroll_MapsResponse(bool ok){ svc.Setup(x=>x.EnrollCourseAsync(7,1)).ReturnsAsync(ok?ApiResponse<EnrollmentDto>.SuccessResponse(new EnrollmentDto()):ApiResponse<EnrollmentDto>.FailureResponse("error")); var r=await Controller.EnrollCourse(1); Assert.Equal(ok?typeof(OkObjectResult):typeof(BadRequestObjectResult),r.Result!.GetType()); user.Verify(x=>x.RequireLearner(),Times.Once); }
    [Theory][InlineData(true)][InlineData(false)] public async Task Cancel_MapsResponse(bool ok){ svc.Setup(x=>x.CancelPendingEnrollmentAsync(7,1)).ReturnsAsync(ok?ApiResponse<bool>.SuccessResponse(true):ApiResponse<bool>.FailureResponse("error")); var r=await Controller.CancelPendingEnrollment(1); Assert.Equal(ok?typeof(OkObjectResult):typeof(BadRequestObjectResult),r.Result!.GetType()); user.Verify(x=>x.RequireLearner(),Times.Once); }
    [Fact] public async Task Mine_UsesCurrentUser(){ svc.Setup(x=>x.GetMyEnrollmentsAsync(7)).ReturnsAsync(ApiResponse<List<EnrollmentDto>>.SuccessResponse(new())); Assert.IsType<OkObjectResult>((await Controller.GetMyEnrollments()).Result); svc.Verify(x=>x.GetMyEnrollmentsAsync(7),Times.Once); }
    [Theory][InlineData(true)][InlineData(false)] public async Task Students_MapsResponse(bool ok){ svc.Setup(x=>x.GetCourseStudentsAsync(7,1)).ReturnsAsync(ok?ApiResponse<List<CourseEnrolledStudentDto>>.SuccessResponse(new()):ApiResponse<List<CourseEnrolledStudentDto>>.FailureResponse("error")); Assert.Equal(ok?typeof(OkObjectResult):typeof(BadRequestObjectResult),(await Controller.GetCourseStudents(1)).Result!.GetType()); }
    [Theory][InlineData(true)][InlineData(false)] public async Task Insights_MapsResponse(bool ok){ svc.Setup(x=>x.GetCourseStudentInsightsAsync(7,1)).ReturnsAsync(ok?ApiResponse<List<CourseStudentInsightDto>>.SuccessResponse(new()):ApiResponse<List<CourseStudentInsightDto>>.FailureResponse("error")); Assert.Equal(ok?typeof(OkObjectResult):typeof(BadRequestObjectResult),(await Controller.GetCourseStudentInsights(1)).Result!.GetType()); }
    [Fact] public async Task Stats_Empty_ReturnsOk()=>Assert.IsType<OkObjectResult>(await Controller.GetInstructorCourseStats());
    [Theory][InlineData(0)][InlineData(1)][InlineData(2)][InlineData(3)] public async Task ExtensionCreate_MapsErrors(int kind){ var setup=ext.Setup(x=>x.CreateAsync(7,1,It.IsAny<CreateAccessExtensionRequest>(),It.IsAny<CancellationToken>())); if(kind==0)setup.ReturnsAsync(new EnrollmentAccessExtensionDto()); else if(kind==1)setup.ThrowsAsync(new KeyNotFoundException()); else if(kind==2)setup.ThrowsAsync(new InvalidOperationException()); else setup.ThrowsAsync(new DbUpdateException()); var result=await Extension.Create(1,new(),default); Assert.Equal(kind==0?typeof(OkObjectResult):kind==1?typeof(NotFoundObjectResult):typeof(ConflictObjectResult),result.GetType()); }
    [Fact] public async Task ExtensionLists(){ ext.Setup(x=>x.GetMineAsync(7,default)).ReturnsAsync(new List<EnrollmentAccessExtensionDto>()); ext.Setup(x=>x.GetPendingAsync(default)).ReturnsAsync(new List<EnrollmentAccessExtensionDto>()); Assert.IsType<OkObjectResult>(await Extension.Mine(default)); Assert.IsType<OkObjectResult>(await Extension.Pending(default)); }
    [Theory][InlineData(true,0)][InlineData(false,0)][InlineData(true,1)][InlineData(false,2)] public async Task ExtensionDecision(bool approve,int kind){ var setup=ext.Setup(x=>x.DecideAsync(1,7,approve,It.IsAny<DecideAccessExtensionRequest>(),It.IsAny<CancellationToken>())); if(kind==0)setup.ReturnsAsync(new EnrollmentAccessExtensionDto()); else if(kind==1)setup.ThrowsAsync(new KeyNotFoundException()); else setup.ThrowsAsync(new InvalidOperationException()); var c=Extension; var r=approve?await c.Approve(1,new(),default):await c.Reject(1,new(),default); Assert.Equal(kind==0?typeof(OkObjectResult):kind==1?typeof(NotFoundObjectResult):typeof(ConflictObjectResult),r.GetType()); }
    public void Dispose()=>db.Dispose();
}
