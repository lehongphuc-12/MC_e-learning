using MC_BE.Features.Quizzes.Controllers;
using MC_BE.Features.Quizzes.DTOs;
using MC_BE.Features.Quizzes.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging.Abstractions;
using System.Security.Claims;
using Moq;
using Xunit;
namespace MC_BE.Tests.Features.Quizzes;
public class QuizControllerTests
{
    private readonly Mock<IQuizService> service=new();
    private QuizzesController Controller(string? id="1",string role="Instructor")
    {
        var claims=new List<Claim>{new(ClaimTypes.Role,role)}; if(id!=null) claims.Add(new(ClaimTypes.NameIdentifier,id));
        return new QuizzesController(service.Object,null!,null!,NullLogger<QuizzesController>.Instance,null!,null!,null!,null!){ControllerContext=new ControllerContext{HttpContext=new DefaultHttpContext{User=new ClaimsPrincipal(new ClaimsIdentity(claims,"Test"))}}};
    }
    [Fact] public async Task MissingQuizReturns404()=>Assert.IsType<NotFoundObjectResult>((await Controller().GetQuiz(9)).Result);
    [Theory] [InlineData(1,true)] [InlineData(2,false)]
    public async Task InstructorOwnership(int owner,bool allowed)
    {
        service.Setup(x=>x.GetQuizByIdAsync(9)).ReturnsAsync(new QuizDto{QuizId=9,CreatedById=owner});
        var result=(await Controller().GetQuiz(9)).Result;
        if(allowed) Assert.IsType<OkObjectResult>(result); else Assert.IsType<ForbidResult>(result);
    }
    [Fact] public async Task CreateRequiresIdentity()=>Assert.IsType<UnauthorizedObjectResult>((await Controller(null).CreateQuiz(new())).Result);
    [Fact] public async Task CreateInvalidModel()
    { var c=Controller(); c.ModelState.AddModelError("Title","Required"); Assert.IsType<BadRequestObjectResult>((await c.CreateQuiz(new())).Result); service.VerifyNoOtherCalls(); }
    [Fact] public async Task UpdateRequiresIdentity()=>Assert.IsType<UnauthorizedObjectResult>((await Controller(null).UpdateQuiz(9,new())).Result);
    [Fact] public async Task TakeRequiresIdentity()=>Assert.IsType<UnauthorizedObjectResult>((await Controller(null).TakeQuiz(9)).Result);
    [Fact] public async Task SubmitRequiresIdentity()=>Assert.IsType<UnauthorizedObjectResult>((await Controller(null).SubmitQuiz(9,new())).Result);
    [Fact] public async Task ResultRequiresIdentity()=>Assert.IsType<UnauthorizedObjectResult>((await Controller(null).GetQuizResult(9,3)).Result);
    [Fact] public async Task GradeRequiresIdentity()=>Assert.IsType<UnauthorizedObjectResult>((await Controller(null).GradeQuizAnswer(3,new())).Result);
    [Fact] public async Task LatestMissing()=>Assert.IsType<NotFoundObjectResult>(await Controller().GetLatestQuizResult(9));
    [Fact] public async Task LatestExists(){service.Setup(x=>x.GetLatestQuizResultAsync(9,1)).ReturnsAsync(3);Assert.IsType<OkObjectResult>(await Controller().GetLatestQuizResult(9));}
    [Fact] public async Task InvalidHistoryId()=>Assert.IsType<BadRequestObjectResult>((await Controller().GetMyQuizAttempts(0)).Result);
    [Fact] public async Task EmptyMedia()=>Assert.IsType<BadRequestObjectResult>(await Controller().UploadQuizMedia(null,"AUDIO"));
    [Theory] [InlineData("test.exe","AUDIO")] [InlineData("test.mp3","UNKNOWN")]
    public async Task InvalidMedia(string name,string type){using var stream=new MemoryStream(new byte[]{1});Assert.IsType<BadRequestObjectResult>(await Controller().UploadQuizMedia(new FormFile(stream,0,1,"file",name),type));}
}
