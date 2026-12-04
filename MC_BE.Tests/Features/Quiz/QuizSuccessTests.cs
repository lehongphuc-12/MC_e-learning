using MC_BE.Core.Entities;
using MC_BE.Core.Enums;
using MC_BE.Features.Quizzes.DTOs;
using MC_BE.Features.Quizzes.Services;
using MC_BE.Features.Learning.Services.Interfaces;
using Moq;
using Xunit;
namespace MC_BE.Tests.Features.Quizzes;
public partial class QuizServiceTests
{
    private static Mock<ILearningAccessService> Access(bool allowed = true)
    {
        var mock = new Mock<ILearningAccessService>();
        mock.Setup(x => x.CheckQuizAsync(1,9)).ReturnsAsync((allowed, allowed ? null : "Locked"));
        return mock;
    }
    [Fact] public async Task CreateFinalQuizPersistsHeader()
    {
        var svc = Service(courses: new[]{new Course{CourseId=9,InstructorId=1}});
        var result = await svc.CreateQuizAsync(1,new CreateQuizRequest{CourseId=9,Title="  Final  ",Purpose=QuizPurpose.FINAL_ASSESSMENT,MaxAttempts=3,Questions=new(){new(){QuestionText="Essay",QuestionType=QuestionType.ESSAY,Points=10}}});
        Assert.NotNull(result); Assert.Equal("Final",result.Title); Assert.Equal(80m,result.PassingScore); Assert.Equal(0,result.MaxAttempts);
    }
    [Fact] public async Task UpdateExistingQuestionAndHeader()
    {
        var q = new Question{QuestionId=2,QuizId=9,QuestionText="Old",QuestionType=QuestionType.ESSAY,Points=10};
        var quiz = new Quiz{QuizId=9,CreatedById=1,Purpose=QuizPurpose.FINAL_ASSESSMENT,Questions=new List<Question>{q}};
        var result=await Service(quizzes:new[]{quiz},questions:new[]{q}).UpdateQuizAsync(1,9,new UpdateQuizRequest{Title="New",Purpose=QuizPurpose.FINAL_ASSESSMENT,Questions=new(){new(){QuestionId=2,QuestionText="Updated",QuestionType=QuestionType.ESSAY,Points=5}}});
        Assert.Equal("New",result!.Title); Assert.Equal("Updated",Assert.Single(result.Questions).QuestionText); Assert.Equal(5m,q.Points);
    }
    [Fact] public async Task TakeResumesExistingAttempt()
    {
        var quiz=new Quiz{QuizId=9,Status=QuizStatus.ACTIVE};
        var attempt=new QuizAttempt{AttemptId=3,QuizId=9,UserId=1,AttemptNumber=2,StartedAt=DateTime.UtcNow};
        var result=await Service(quizzes:new[]{quiz},attempts:new[]{attempt},access:Access()).TakeQuizAsync(1,9);
        Assert.Equal(3,result!.AttemptId); Assert.Equal(2,result.AttemptNumber);
    }
    [Fact] public async Task TakeDeniedByLearningAccess() => await Assert.ThrowsAsync<InvalidOperationException>(()=>Service(quizzes:new[]{new Quiz{QuizId=9,Status=QuizStatus.ACTIVE}},access:Access(false)).TakeQuizAsync(1,9));
    [Theory] [InlineData(QuestionType.SINGLE_CHOICE,1,QuizAttemptStatus.PASSED)] [InlineData(QuestionType.SINGLE_CHOICE,2,QuizAttemptStatus.FAILED)] [InlineData(QuestionType.ESSAY,0,QuizAttemptStatus.PENDING_GRADING)]
    public async Task SubmitPersistsResult(QuestionType type,int choice,QuizAttemptStatus expected)
    {
        var quiz=new Quiz{QuizId=9,CreatedById=7};
        var attempt=new QuizAttempt{AttemptId=3,QuizId=9,UserId=1,Quiz=quiz,StartedAt=DateTime.UtcNow};
        var question=new Question{QuestionId=4,QuizId=9,QuestionType=type,Points=10,IsRequired=true};
        var svc=Service(attempts:new[]{attempt},questions:new[]{question},choices:new[]{new Choice{ChoiceId=1,QuestionId=4,IsCorrect=true},new Choice{ChoiceId=2,QuestionId=4}},access:Access());
        var payload=new SubmitQuizAnswerRequest{QuestionId=4,TextAnswer="Essay answer"}; if(choice>0) payload.SelectedChoiceId=choice;
        var result=await svc.SubmitQuizAsync(1,9,new SubmitQuizRequest{AttemptId=3,Answers=new(){payload}});
        Assert.NotNull(result); Assert.NotNull(attempt.SubmittedAt); Assert.Equal(expected,attempt.ResultStatus);
        Assert.Equal(expected==QuizAttemptStatus.PENDING_GRADING ? (decimal?)null : choice==1 ? 100m : 0m,attempt.Score);
    }
    [Theory] [InlineData(8,QuizAttemptStatus.PASSED)] [InlineData(7,QuizAttemptStatus.FAILED)]
    public async Task ManualGradeFinalizesAttempt(int score,QuizAttemptStatus expected)
    {
        var attempt=new QuizAttempt{AttemptId=3,QuizId=9,UserId=1,Quiz=new Quiz{QuizId=9,CreatedById=7},SubmittedAt=DateTime.UtcNow,ResultStatus=QuizAttemptStatus.PENDING_GRADING};
        var answer=new QuizAnswer{QuizAnswerId=5,AttemptId=3,QuestionId=4,MaxScore=10};
        var result=await Service(attempts:new[]{attempt},answers:new[]{answer},questions:new[]{new Question{QuestionId=4,QuizId=9,QuestionType=QuestionType.ESSAY}}).GradeQuizAnswerAsync(7,5,new ManualGradeQuizAnswerRequest{Score=score,TeacherFeedback="  Good  "});
        Assert.NotNull(result); Assert.Equal((decimal)score,answer.Score); Assert.Equal("Good",answer.TeacherFeedback); Assert.Equal(expected,attempt.ResultStatus);
    }
}
