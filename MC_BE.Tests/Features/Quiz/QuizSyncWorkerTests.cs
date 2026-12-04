using MC_BE.Core.Entities;
using MC_BE.Core.Enums;
using MC_BE.Features.Quizzes.Sync;
using MC_BE.Features.Quizzes.Services.Interfaces;
using MC_BE.Shared.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Xunit;
namespace MC_BE.Tests.Features.Quizzes;
public class QuizSyncWorkerTests
{
    private static SmartMcDbContext Db()=>new(new DbContextOptionsBuilder<SmartMcDbContext>().UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);
    [Fact] public async Task SyncOwnershipGuardsDoNotContactGoogleOrPostgres()
    {
        using var db=Db(); var sync=new QuizFullSyncService(db,null!); var ct=CancellationToken.None;
        Assert.Equal("NOT_FOUND",(await sync.PlanAsync(9,1,ct)).Status);
        Assert.Equal("NOT_FOUND",(await sync.AdoptAsync(9,1,ct)).Status);
        Assert.Equal("NOT_FOUND",(await sync.ExecuteAsync(9,1,ct)).Status);
        Assert.Equal("NOT_FOUND",(await sync.BootstrapFromSheetAsync(9,1,ct)).Status);
        Assert.Equal("NOT_FOUND",(await sync.ResolveConflictAsync(9,1,"Quizzes",9,"Title","SHEET",ct)).Status);
        Assert.Equal("NOT_FOUND",(await new QuizSyncSafetyService(db,null!).CheckAsync(9,1,ct)).Status);
        Assert.Equal("NOT_AUTHORIZED_OR_MISSING",(await new QuizSyncReviewService(null!,null!,db).ReviewAsync(9,1,ct)).Status);
    }
    [Fact] public async Task ExistingAttemptsBlockSyncWrites()
    {
        using var db=Db(); db.Quizzes.Add(new Quiz{QuizId=9,CreatedById=1}); db.QuizAttempts.Add(new QuizAttempt{AttemptId=3,QuizId=9,UserId=2}); await db.SaveChangesAsync();
        var sync=new QuizFullSyncService(db,null!);
        Assert.Equal("HAS_ATTEMPTS",(await sync.ExecuteAsync(9,1,default)).Status);
        Assert.Equal("HAS_ATTEMPTS",(await sync.BootstrapFromSheetAsync(9,1,default)).Status);
        Assert.Equal("INVALID_REQUEST",(await sync.ResolveConflictAsync(9,1,"Quizzes",9,"Title","INVALID",default)).Status);
    }
    [Fact] public async Task ImportRejectsMissingCourseAndEmptyWorkbook()
    {
        using var db=Db(); var service=new Mock<IQuizService>(); var import=new QuizImportService(db,service.Object);
        var result=await import.PreviewAsync(new(),9,3,"",1,default);
        Assert.False(result.CanImport); Assert.NotEmpty(result.Errors); service.VerifyNoOtherCalls();
    }
    [Fact] public async Task DisabledAutoSyncDoesNotCreateScope()
    {
        var scopes=new Mock<IServiceScopeFactory>(MockBehavior.Strict);
        using var worker=new QuizAutoSyncWorker(scopes.Object,new ConfigurationBuilder().Build(),NullLogger<QuizAutoSyncWorker>.Instance);
        await worker.StartAsync(default); await worker.ExecuteTask!; await worker.StopAsync(default); scopes.VerifyNoOtherCalls();
    }
    [Theory] [InlineData(QuizPurpose.PRACTICE)] [InlineData(QuizPurpose.DAILY_PRACTICE)] [InlineData(QuizPurpose.CHAPTER_ASSESSMENT)] [InlineData(QuizPurpose.FINAL_ASSESSMENT)]
    public async Task AvailabilityWorkerLeavesLearnerDeadlineQuizzesUnchanged(QuizPurpose purpose)
    {
        // Reuse a single database name across scopes.
        var name=Guid.NewGuid().ToString(); var services=new ServiceCollection(); services.AddDbContext<SmartMcDbContext>(o=>o.UseInMemoryDatabase(name));
        using var provider=services.BuildServiceProvider(); using var scope=provider.CreateScope(); var db=scope.ServiceProvider.GetRequiredService<SmartMcDbContext>();
        db.Quizzes.Add(new Quiz{QuizId=9,CreatedById=1,Purpose=purpose,Status=QuizStatus.ACTIVE,AvailableUntil=DateTime.UtcNow.AddDays(-1)}); await db.SaveChangesAsync();
        using var worker=new QuizAvailabilityWorker(provider.GetRequiredService<IServiceScopeFactory>(),NullLogger<QuizAvailabilityWorker>.Instance);
        var method=typeof(QuizAvailabilityWorker).GetMethod("ApplyTransitionsAsync",System.Reflection.BindingFlags.NonPublic|System.Reflection.BindingFlags.Instance)!;
        await (Task)method.Invoke(worker,new object[]{CancellationToken.None})!;
        db.ChangeTracker.Clear(); Assert.Equal(QuizStatus.ACTIVE,(await db.Quizzes.SingleAsync()).Status);
    }
}
