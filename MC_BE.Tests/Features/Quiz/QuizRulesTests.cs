using MC_BE.Core.Entities;
using MC_BE.Core.Enums;
using MC_BE.Features.Quizzes.DTOs;
using MC_BE.Features.Quizzes.Services;
using Xunit;
namespace MC_BE.Tests.Features.Quizzes;
using System.Reflection;
public class QuizRulesTests
{
    private static object? Call(string name, params object?[] args)
    {
        try { return typeof(QuizService).GetMethod(name,BindingFlags.NonPublic|BindingFlags.Static)!.Invoke(null,args); }
        catch(TargetInvocationException e) when(e.InnerException != null) { System.Runtime.ExceptionServices.ExceptionDispatchInfo.Capture(e.InnerException).Throw(); throw; }
    }
    [Theory]
    [InlineData(QuestionType.SINGLE_CHOICE, false)]
    [InlineData(QuestionType.MULTIPLE_CHOICE, false)]
    [InlineData(QuestionType.TRUE_FALSE, false)]
    [InlineData(QuestionType.FILL_BLANK, true)]
    [InlineData(QuestionType.LISTEN_IDENTIFY_ERROR, false)]
    [InlineData(QuestionType.LISTEN_LOCATE_ERROR, false)]
    [InlineData(QuestionType.AUDIO_COMPARISON, false)]
    [InlineData(QuestionType.LISTEN_CLASSIFY, false)]
    [InlineData(QuestionType.SCRIPT_ANNOTATION, false)]
    [InlineData(QuestionType.SCRIPT_WRITING, false)]
    [InlineData(QuestionType.ARRANGE_SCRIPT, false)]
    [InlineData(QuestionType.ERROR_CORRECTION_LAB, false)]
    [InlineData(QuestionType.SCENARIO_DECISION_TREE, false)]
    [InlineData(QuestionType.ESSAY, true)]
    public void EmptyChildrenValidation(QuestionType type,bool valid)
    {
        var create=new CreateQuestionRequest{QuestionText="Question",QuestionType=type};
        var update=new UpdateQuestionRequest{QuestionText="Question",QuestionType=type};
        if(valid){Call("ValidateQuestion",create);Call("ValidateUpdateQuestion",update);}
        else {Assert.Throws<ArgumentException>(()=>Call("ValidateQuestion",create));Assert.Throws<ArgumentException>(()=>Call("ValidateUpdateQuestion",update));}
    }
    [Theory]
    [InlineData("",1)] [InlineData(" ",1)] [InlineData("Question",0)] [InlineData("Question",-1)]
    public void InvalidCommon(string text,int points) => Assert.Throws<ArgumentException>(()=>Call("ValidateCommon",text,(decimal)points));
    [Theory]
    [InlineData("https://youtu.be/abcdefghijk",true)] [InlineData("https://www.youtube.com/watch?v=abcdefghijk",true)] [InlineData("https://www.youtube.com/embed/abcdefghijk",true)] [InlineData("http://youtu.be/abcdefghijk",false)] [InlineData("https://youtube.com.evil.test/watch?v=abcdefghijk",false)] [InlineData("https://youtu.be/short",false)] [InlineData(null,false)]
    public void YouTubeValidation(string? url,bool expected)=>Assert.Equal(expected,(bool)Call("IsYouTubeVideo",url)!);
    [Theory]
    [InlineData("  HELLO   WORLD ",true)] [InlineData("hello world",true)] [InlineData("wrong",false)] [InlineData(null,false)]
    public void FillBlank(string? text,bool correct)
    {
        var answer=new QuizAnswer{MaxScore=5};
        Call("ScoreFillBlankAnswer",answer,new List<Choice>{new(){ChoiceText="Hello World",IsCorrect=true}},text);
        Assert.Equal(correct,answer.IsCorrect);Assert.Equal(correct?5m:0m,answer.Score);
    }
    [Theory]
    [InlineData("1,2",true)] [InlineData("2,1",true)] [InlineData("1",false)] [InlineData("1,2,3",false)] [InlineData("1,1,2",false)] [InlineData("",false)]
    public void ChoiceScoring(string ids,bool correct)
    {
        var answer=new QuizAnswer{MaxScore=5};
        Call("ScoreChoiceAnswer",answer,new List<Choice>{new(){ChoiceId=1,IsCorrect=true},new(){ChoiceId=2,IsCorrect=true},new(){ChoiceId=3}},ids.Split(',',StringSplitOptions.RemoveEmptyEntries).Select(int.Parse).ToList());
        Assert.Equal(correct,answer.IsCorrect);Assert.Equal(correct?5m:0m,answer.Score);
    }
    [Theory]
    [InlineData(1,2,10,5)] [InlineData(3,2,10,10)] [InlineData(-1,2,10,0)] [InlineData(1,0,10,0)]
    public void ScaledScore(int raw,int max,int points,int expected)=>Assert.Equal((decimal)expected,(decimal)Call("ScaleScore",(decimal)raw,(decimal)max,(decimal)points)!);
}
