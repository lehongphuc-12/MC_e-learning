using MC_BE.Core.Entities;
using MC_BE.Core.Enums;
using MC_BE.Features.Courses.Services;
using MC_BE.Features.Courses.Services.Interfaces;
using MC_BE.Features.Learning.Services.Interfaces;
using MC_BE.Shared.Data;
using MC_BE.Shared.Repositories;
using MC_BE.Shared.Services.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Moq;

namespace MC_BE.Tests.Features.Courses;

public abstract class CourseServiceTestBase : IDisposable
{
    protected readonly SmartMcDbContext Db;
    protected readonly CourseService Service;
    protected readonly Mock<IR2StorageService> R2 = new();

    protected CourseServiceTestBase()
    {
        var options = new DbContextOptionsBuilder<SmartMcDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .ConfigureWarnings(warnings => warnings.Ignore(InMemoryEventId.TransactionIgnoredWarning))
            .Options;
        Db = new SmartMcDbContext(options);
        Db.Database.EnsureCreated();

        R2.Setup(storage => storage.ExtractKeyFromUrl(It.IsAny<string>()))
            .Returns((string?)null);

        Service = new CourseService(
            new GenericRepository<Course>(Db),
            new GenericRepository<Category>(Db),
            new GenericRepository<Enrollment>(Db),
            new GenericRepository<PaymentItem>(Db),
            new GenericRepository<SpeakingSubmission>(Db),
            new GenericRepository<Quiz>(Db),
            new GenericRepository<QuizAttempt>(Db),
            new GenericRepository<User>(Db),
            new GenericRepository<Lesson>(Db),
            new GenericRepository<SpeakingScript>(Db),
            new GenericRepository<CourseMaterial>(Db),
            new GenericRepository<LessonProgress>(Db),
            new GenericRepository<Certificate>(Db),
            new GenericRepository<Module>(Db),
            new GenericRepository<VideoUploadSession>(Db),
            new GenericRepository<CourseSyllabusVersion>(Db),
            new GenericRepository<CourseSyllabusUploadSession>(Db),
            new GenericRepository<CourseReview>(Db),
            new GenericRepository<R2ObjectDeletionJob>(Db),
            new GenericRepository<CourseDeletionRequest>(Db),
            new UnitOfWork(Db),
            R2.Object,
            Mock.Of<ICourseGiftAccessService>(),
            Mock.Of<ILearningProgressService>());
    }

    protected User AddInstructor(int id = 1, string name = "Instructor")
    {
        var user = new User
        {
            UserId = id,
            RoleId = 2,
            FullName = name,
            Email = $"instructor{id}@example.com",
            Status = "ACTIVE",
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow,
        };
        Db.Users.Add(user);
        Db.SaveChanges();
        return user;
    }

    protected Course AddCourse(int id, int instructorId, string title, CourseStatus status = CourseStatus.DRAFT)
    {
        var course = new Course
        {
            CourseId = id,
            InstructorId = instructorId,
            Title = title,
            Slug = $"course-{id}",
            Description = "Course description",
            Price = 100_000,
            IsFree = false,
            Status = status,
            CreatedAt = DateTime.UtcNow.AddMinutes(-1),
            UpdatedAt = DateTime.UtcNow,
        };
        Db.Courses.Add(course);
        Db.SaveChanges();
        return course;
    }

    public void Dispose()
    {
        Db.Database.EnsureDeleted();
        Db.Dispose();
        GC.SuppressFinalize(this);
    }
}
