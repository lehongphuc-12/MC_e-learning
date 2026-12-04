using MC_BE.Core.Entities;
using MC_BE.Features.Quizzes.DTOs;
using MC_BE.Features.Quizzes.Services;
using System.Reflection;
using Xunit;
namespace MC_BE.Tests.Features.Quizzes;
public partial class QuizServiceTests
{
    private static Task Score(string method, params object[] args) => (Task)typeof(QuizService).GetMethod(method,BindingFlags.Instance|BindingFlags.NonPublic)!.Invoke(Service(),args)!;
    [Theory] [InlineData(150,"E",10)] [InlineData(150,"wrong",5)] [InlineData(250,"E",0)]
    public async Task ErrorRegionPartialCredit(int start,string code,int expected)
    {
        var answer=new QuizAnswer{MaxScore=10};
        await Score("ScoreErrorRegionsAsync",answer,new List<SubmitErrorRegionRequest>{new(){SelectedStartTimeMs=start,SelectedErrorCode=code}},new List<QuestionErrorRegion>{new(){ErrorRegionId=1,StartTimeMs=100,EndTimeMs=200,ErrorCode="E",Points=2}});
        Assert.Equal((decimal)expected,answer.Score);
    }
    [Theory] [InlineData(2,4,10)] [InlineData(10,12,0)]
    public async Task AnnotationOverlap(int start,int end,int expected)
    {
        var answer=new QuizAnswer{MaxScore=10};
        await Score("ScoreAnnotationsAsync",answer,new List<SubmitAnnotationRequest>{new(){StartIndex=start,EndIndex=end}},new List<QuestionAnnotation>{new(){AnnotationId=1,StartIndex=1,EndIndex=5,Points=2}});
        Assert.Equal((decimal)expected,answer.Score);
    }
    [Theory] [InlineData(1,10)] [InlineData(2,5)]
    public async Task ArrangeWithOmittedDistractor(int order,int expected)
    {
        var answer=new QuizAnswer{MaxScore=10};
        await Score("ScoreArrangeAsync",answer,new List<SubmitArrangeItemRequest>{new(){ArrangeItemId=1,IsIncluded=true,SelectedOrder=order}},new List<QuestionArrangeItem>{new(){ArrangeItemId=1,CorrectOrder=1},new(){ArrangeItemId=2,IsDistractor=true}});
        Assert.Equal((decimal)expected,answer.Score);
    }
    [Fact] public async Task ArrangeRejectsForeignItem() => await Assert.ThrowsAsync<ArgumentException>(()=>Score("ScoreArrangeAsync",new QuizAnswer(),new List<SubmitArrangeItemRequest>{new(){ArrangeItemId=99}},new List<QuestionArrangeItem>()));
    [Theory] [InlineData(1,10)] [InlineData(2,0)]
    public async Task ErrorCorrectionChoiceOnly(int choice,int expected)
    {
        var answer=new QuizAnswer{MaxScore=10};
        await Score("ScoreErrorCorrectionLabAsync",answer,new SubmitQuizAnswerRequest{SelectedChoiceId=choice},new List<Choice>{new(){ChoiceId=1,IsCorrect=true}},new List<QuestionErrorRegion>());
        Assert.Equal((decimal)expected,answer.Score);
    }
    [Fact] public async Task ScenarioCompletesAtEndNode()
    {
        var answer=new QuizAnswer{MaxScore=10};
        await Score("ScoreScenarioAsync",answer,new List<SubmitScenarioPathRequest>{new(){NodeId=1,ScenarioChoiceId=3,StepOrder=1}},new List<ScenarioNode>{new(){NodeId=1,IsStartNode=true},new(){NodeId=2,IsEndNode=true}},new List<ScenarioChoice>{new(){ScenarioChoiceId=3,NodeId=1,NextNodeId=2,Score=12}});
        Assert.Equal(10m,answer.Score); Assert.True(answer.IsCorrect);
    }
    [Fact] public async Task ScenarioRejectsWrongStart() => await Assert.ThrowsAsync<ArgumentException>(()=>Score("ScoreScenarioAsync",new QuizAnswer(),new List<SubmitScenarioPathRequest>{new(){NodeId=2,StepOrder=1}},new List<ScenarioNode>{new(){NodeId=1,IsStartNode=true}},new List<ScenarioChoice>()));
}
