using MC_BE.Core.Entities;
using MC_BE.Core.Enums;
using MC_BE.Features.Quizzes.DTOs;
using MC_BE.Features.Quizzes.Services;
using Xunit;
namespace MC_BE.Tests.Features.Quizzes;
using MC_BE.Features.Learning.Services;
public class QuizDeadlineTests
{
    [Theory]
    [InlineData(QuizPurpose.PRACTICE,true)] [InlineData(QuizPurpose.DAILY_PRACTICE,true)] [InlineData(QuizPurpose.CHAPTER_ASSESSMENT,true)] [InlineData(QuizPurpose.FINAL_ASSESSMENT,false)]
    public void Deadline(QuizPurpose purpose,bool individual)
    {
        var completed=new DateTime(2026,1,1);var configured=completed.AddDays(20);
        Assert.Equal(individual,QuizDeadlinePolicy.UsesLearnerSpecificDeadline(purpose));
        Assert.Equal(individual?completed.AddDays(7):configured,QuizDeadlinePolicy.ResolveDueAt(purpose,completed,configured));
        Assert.Equal(individual?(DateTime?)null:configured,QuizDeadlinePolicy.ResolveDueAt(purpose,null,configured));
    }
    [Fact] public void ChapterUsesLastVideoInModule()
    {
        var videos=new[]{new QuizDeadlinePolicy.VideoLesson(1,2,1),new QuizDeadlinePolicy.VideoLesson(2,2,3),new QuizDeadlinePolicy.VideoLesson(3,3,9)};
        Assert.Equal(2,QuizDeadlinePolicy.ResolveAnchorLessonId(QuizPurpose.CHAPTER_ASSESSMENT,null,2,new[]{2,3},videos));
        Assert.Null(QuizDeadlinePolicy.ResolveAnchorLessonId(QuizPurpose.CHAPTER_ASSESSMENT,null,9,new[]{2,3},videos));
        Assert.Equal(1,QuizDeadlinePolicy.ResolveAnchorLessonId(QuizPurpose.PRACTICE,1,2,new[]{2,3},videos));
    }
}
