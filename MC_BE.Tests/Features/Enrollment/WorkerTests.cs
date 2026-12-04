using MC_BE.Shared.Data;
using MC_BE.Shared.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;
using EnrollmentEntity = MC_BE.Core.Entities.Enrollment;
namespace MC_BE.Tests.Features.EnrollmentModule;
public class WorkerTests
{
    [Fact] public async Task Worker_ExpiresOnlyDueActiveEnrollments(){ var services=new ServiceCollection(); var name=Guid.NewGuid().ToString(); services.AddDbContext<SmartMcDbContext>(o=>o.UseInMemoryDatabase(name)); using var provider=services.BuildServiceProvider(); using var scope=provider.CreateScope(); var db=scope.ServiceProvider.GetRequiredService<SmartMcDbContext>(); db.Enrollments.AddRange(new EnrollmentEntity{EnrollmentId=1,LearnerId=1,CourseId=1,Status="ACTIVE",ExpiresAt=DateTime.UtcNow.AddDays(-1)},new EnrollmentEntity{EnrollmentId=2,LearnerId=1,CourseId=2,Status="ACTIVE",ExpiresAt=DateTime.UtcNow.AddDays(1)},new EnrollmentEntity{EnrollmentId=3,LearnerId=1,CourseId=3,Status="ACTIVE"},new EnrollmentEntity{EnrollmentId=4,LearnerId=1,CourseId=4,Status="COMPLETED",ExpiresAt=DateTime.UtcNow.AddDays(-1)}); await db.SaveChangesAsync(); using var worker=new EnrollmentExpirationWorker(provider,NullLogger<EnrollmentExpirationWorker>.Instance); await worker.StartAsync(CancellationToken.None); try { using var timeout=new CancellationTokenSource(TimeSpan.FromSeconds(5)); while(await db.Enrollments.AsNoTracking().Where(e=>e.EnrollmentId==1).Select(e=>e.Status).SingleAsync()!="EXPIRED") await Task.Delay(20,timeout.Token); var rows=await db.Enrollments.AsNoTracking().OrderBy(e=>e.EnrollmentId).Select(e=>e.Status).ToListAsync(); Assert.Equal(new[]{"EXPIRED","ACTIVE","ACTIVE","COMPLETED"},rows); } finally { await worker.StopAsync(CancellationToken.None); } }
}
