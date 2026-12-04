using MC_BE.Core.Entities;
using MC_BE.Core.Enums;
using MC_BE.Features.Quizzes.DTOs;
using MC_BE.Features.Quizzes.Services;
using Xunit;
namespace MC_BE.Tests.Features.Quizzes;
using Moq;
using System.Linq.Expressions;
using MC_BE.Shared.Repositories.Interfaces;
using MC_BE.Features.Learning.Services.Interfaces;
public partial class QuizServiceTests
{
    private static Mock<IGenericRepository<T>> Repo<T>(params T[] rows) where T:class
    {
        var mock = new Mock<IGenericRepository<T>>();
        var data = rows.ToList();
        mock.Setup(x => x.AddAsync(It.IsAny<T>())).Callback<T>(data.Add).Returns(Task.CompletedTask);
        mock.Setup(x => x.FindAsync(It.IsAny<Expression<Func<T,bool>>>(), It.IsAny<Expression<Func<T,object>>[]>()))
            .ReturnsAsync((Expression<Func<T,bool>> predicate, Expression<Func<T,object>>[] includes) => data.Where(predicate.Compile()).ToList());
        return mock;
    }
    private static QuizService Service(Quiz[]? quizzes = null, Course[]? courses = null, QuizAttempt[]? attempts = null, QuizAnswer[]? answers = null, Question[]? questions = null, Choice[]? choices = null, Mock<ILearningAccessService>? access = null) => new(
        Repo<Quiz>(quizzes ?? Array.Empty<Quiz>()).Object,
        Repo<Question>(questions ?? Array.Empty<Question>()).Object,
        Repo<Choice>(choices ?? Array.Empty<Choice>()).Object,
        Repo<QuestionMedia>().Object,
        Repo<QuestionErrorRegion>().Object,
        Repo<QuestionAnnotation>().Object,
        Repo<QuestionArrangeItem>().Object,
        Repo<QuestionWritingConfig>().Object,
        Repo<ScenarioNode>().Object,
        Repo<ScenarioChoice>().Object,
        Repo<QuizAttempt>(attempts ?? Array.Empty<QuizAttempt>()).Object,
        Repo<RemedialRetakeGrant>().Object,
        Repo<QuizAnswer>(answers ?? Array.Empty<QuizAnswer>()).Object,
        Repo<QuizAnswerSelectedChoice>().Object,
        Repo<QuizAnswerErrorRegion>().Object,
        Repo<QuizAnswerAnnotation>().Object,
        Repo<QuizAnswerArrangeItem>().Object,
        Repo<QuizAnswerScenarioPath>().Object,
        Repo<Course>(courses ?? Array.Empty<Course>()).Object,
        Repo<Lesson>().Object,
        Repo<Module>().Object,
        Repo<User>().Object,
        new Mock<IUnitOfWork>().Object,
        (access ?? new Mock<ILearningAccessService>()).Object);
    [Fact] public async Task MissingCourse() => await Assert.ThrowsAsync<ArgumentException>(() => Service().CreateQuizAsync(1,new CreateQuizRequest { CourseId=9 }));
    [Fact] public async Task ForeignCourse() => await Assert.ThrowsAsync<UnauthorizedAccessException>(() => Service(courses: new[]{new Course {CourseId=9,InstructorId=2}}).CreateQuizAsync(1,new CreateQuizRequest {CourseId=9}));
    [Fact] public async Task MissingQuiz() => await Assert.ThrowsAsync<ArgumentException>(() => Service().UpdateQuizAsync(1,9,new UpdateQuizRequest()));
    [Fact] public async Task ForeignQuiz() => await Assert.ThrowsAsync<UnauthorizedAccessException>(() => Service(quizzes:new[]{new Quiz{QuizId=9,CreatedById=2}}).UpdateQuizAsync(1,9,new UpdateQuizRequest()));
    [Fact] public async Task MissingTake() => await Assert.ThrowsAsync<ArgumentException>(() => Service().TakeQuizAsync(1,9));
    [Fact] public async Task MissingSubmit() => await Assert.ThrowsAsync<ArgumentException>(() => Service().SubmitQuizAsync(1,9,new SubmitQuizRequest()));
    [Fact] public async Task MissingResult() => await Assert.ThrowsAsync<ArgumentException>(() => Service().GetQuizResultAsync(1,9,3));
    [Fact] public async Task MissingInstructorAttempts() => await Assert.ThrowsAsync<ArgumentException>(() => Service().GetInstructorAttemptsAsync(1,9));
    [Fact] public async Task MissingInstructorResult() => await Assert.ThrowsAsync<ArgumentException>(() => Service().GetInstructorAttemptResultAsync(1,9,3));
    [Fact] public async Task MissingGrade() => await Assert.ThrowsAsync<ArgumentException>(() => Service().GradeQuizAnswerAsync(1,9,new ManualGradeQuizAnswerRequest()));
    [Fact] public async Task AlreadySubmitted() => await Assert.ThrowsAsync<ArgumentException>(() => Service(attempts:new[]{new QuizAttempt{AttemptId=3,QuizId=9,UserId=1,SubmittedAt=DateTime.UtcNow}}).SubmitQuizAsync(1,9,new SubmitQuizRequest{AttemptId=3}));
    [Fact] public async Task UnsubmittedResult() => await Assert.ThrowsAsync<ArgumentException>(() => Service(attempts:new[]{new QuizAttempt{AttemptId=3,QuizId=9,UserId=1}}).GetQuizResultAsync(1,9,3));
    [Fact] public async Task MissingQuizReturnsNull() => Assert.Null(await Service().GetQuizByIdAsync(9));
    [Fact] public async Task EmptyCourse() => Assert.Empty(await Service().GetQuizzesByCourseAsync(9));
    [Fact] public async Task EmptyHistory() => Assert.Empty(await Service().GetMyQuizAttemptsAsync(9,1));
    [Fact] public async Task EmptyLatest() => Assert.Null(await Service().GetLatestQuizResultAsync(9,1));
    [Fact] public async Task LatestAndHistoryExcludeOtherUsersAndUnsubmitted()
    {
        var now=DateTime.UtcNow;
        var svc=Service(attempts:new[]{new QuizAttempt{AttemptId=1,QuizId=9,UserId=1,AttemptNumber=1,SubmittedAt=now},new QuizAttempt{AttemptId=2,QuizId=9,UserId=1,AttemptNumber=2,SubmittedAt=now},new QuizAttempt{AttemptId=3,QuizId=9,UserId=1,AttemptNumber=3},new QuizAttempt{AttemptId=4,QuizId=9,UserId=2,AttemptNumber=4,SubmittedAt=now}});
        Assert.Equal(2,await svc.GetLatestQuizResultAsync(9,1));
        Assert.Equal(new[]{2,1},(await svc.GetMyQuizAttemptsAsync(9,1)).Select(x=>x.AttemptId));
    }
}
