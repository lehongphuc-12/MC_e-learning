using System.Text;
using MC_BE.Core.Entities;
using MC_BE.Core.Enums;
using MC_BE.Features.Courses.Services;
using MC_BE.Features.Courses.Services.Interfaces;
using MC_BE.Features.Learning.Services.Interfaces;
using MC_BE.Shared.Data;
using MC_BE.Shared.Repositories;
using MC_BE.Shared.Services.Interfaces;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Logging;
using Moq;

namespace MC_BE.Tests.Features.Courses;

public abstract class LessonVideoUploadTestBase : IDisposable
{
    protected readonly SmartMcDbContext Db;
    protected readonly Mock<IR2StorageService> R2 = new();
    protected readonly Mock<ITranscriptionQueue> TranscriptionQueue = new();
    protected readonly LessonService Service;

    protected LessonVideoUploadTestBase()
    {
        var options = new DbContextOptionsBuilder<SmartMcDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .ConfigureWarnings(warnings => warnings.Ignore(InMemoryEventId.TransactionIgnoredWarning))
            .Options;
        Db = new SmartMcDbContext(options);
        Db.Database.EnsureCreated();

        R2.Setup(storage => storage.ExtractKeyFromUrl(It.IsAny<string>()))
            .Returns((string?)null);
        TranscriptionQueue.Setup(queue => queue.EnqueueAsync(It.IsAny<TranscriptionJob>()))
            .Returns(ValueTask.CompletedTask);

        Service = new LessonService(
            new GenericRepository<Lesson>(Db),
            new GenericRepository<Course>(Db),
            new GenericRepository<CourseMaterial>(Db),
            new GenericRepository<VideoUploadSession>(Db),
            new UnitOfWork(Db),
            R2.Object,
            TranscriptionQueue.Object,
            Mock.Of<ICourseLearningAccessService>(),
            Mock.Of<IMentorChatService>(),
            Mock.Of<ILogger<LessonService>>(),
            Mock.Of<IRemedialAssignmentService>());
    }

    protected User AddInstructor(int id = 1)
    {
        var instructor = new User
        {
            UserId = id,
            RoleId = 2,
            FullName = "Instructor",
            Email = $"instructor{id}@example.com",
            Status = "ACTIVE",
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow,
        };
        Db.Users.Add(instructor);
        Db.SaveChanges();
        return instructor;
    }

    protected Course AddCourse(int id = 1, int instructorId = 1)
    {
        var course = new Course
        {
            CourseId = id,
            InstructorId = instructorId,
            Title = "MC Course",
            Slug = $"mc-course-{id}",
            Price = 100_000,
            Status = CourseStatus.DRAFT,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow,
        };
        Db.Courses.Add(course);
        Db.SaveChanges();
        return course;
    }

    protected Lesson AddLesson(int id = 1, int courseId = 1)
    {
        var lesson = new Lesson
        {
            LessonId = id,
            CourseId = courseId,
            Title = "Video lesson",
            LessonType = LessonType.VIDEO,
            Status = LessonStatus.ACTIVE,
            OrderIndex = 1,
            DurationMinutes = 10,
            CreatedAt = DateTime.UtcNow,
        };
        Db.Lessons.Add(lesson);
        Db.SaveChanges();
        return lesson;
    }

    protected static IFormFile VideoFile(
        string fileName = "lesson.mp4",
        string contentType = "video/mp4",
        byte[]? content = null)
    {
        content ??= Encoding.UTF8.GetBytes("test video bytes");
        var stream = new MemoryStream(content);
        return new FormFile(stream, 0, content.Length, "file", fileName)
        {
            Headers = new HeaderDictionary(),
            ContentType = contentType,
        };
    }

    public void Dispose()
    {
        Db.Database.EnsureDeleted();
        Db.Dispose();
        GC.SuppressFinalize(this);
    }
}
