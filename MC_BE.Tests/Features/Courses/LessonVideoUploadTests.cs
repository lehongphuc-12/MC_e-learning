using FluentAssertions;
using MC_BE.Core.Entities;
using MC_BE.Core.Enums;
using MC_BE.Features.Courses.DTOs;
using MC_BE.Features.Courses.Services.Interfaces;
using Microsoft.AspNetCore.Http;
using Moq;

namespace MC_BE.Tests.Features.Courses;

public sealed class LessonVideoUploadTests : LessonVideoUploadTestBase
{
    [Fact]
    public async Task UploadVideoAsync_WhenInstructorOwnsLesson_UploadsToR2AndStoresObjectKey()
    {
        AddInstructor();
        AddCourse();
        AddLesson();
        R2.Setup(storage => storage.UploadObjectAsync(
                It.IsAny<Stream>(), "lesson.mp4", "video/mp4", "lessons/1"))
            .ReturnsAsync("lessons/1/new-video.mp4");

        var result = await Service.UploadVideoAsync(1, 1, VideoFile());

        result.Should().NotBeNull();
        result!.HasVideo.Should().BeTrue();
        result.RequiresPlaybackUrl.Should().BeTrue();
        Db.CourseMaterials.Should().ContainSingle(material =>
            material.LessonId == 1 && material.MaterialType == MaterialType.VIDEO &&
            material.ObjectKey == "lessons/1/new-video.mp4" && material.FileUrl == string.Empty);
        R2.Verify(storage => storage.UploadObjectAsync(
            It.IsAny<Stream>(), "lesson.mp4", "video/mp4", "lessons/1"), Times.Once);
        TranscriptionQueue.Verify(queue => queue.EnqueueAsync(It.Is<TranscriptionJob>(job =>
            job.LessonId == 1 && job.VideoObjectKey == "lessons/1/new-video.mp4")), Times.Once);
    }

    [Fact]
    public async Task UploadVideoAsync_WhenReplacingExistingVideo_DeletesOldR2ObjectAfterSavingNewKey()
    {
        AddInstructor();
        AddCourse();
        AddLesson();
        Db.CourseMaterials.Add(new CourseMaterial
        {
            CourseId = 1,
            LessonId = 1,
            UploaderId = 1,
            Title = "Old lesson video",
            MaterialType = MaterialType.VIDEO,
            FileUrl = string.Empty,
            ObjectKey = "lessons/1/old-video.mp4",
            CreatedAt = DateTime.UtcNow,
        });
        Db.SaveChanges();
        R2.Setup(storage => storage.UploadObjectAsync(
                It.IsAny<Stream>(), "lesson.mp4", "video/mp4", "lessons/1"))
            .ReturnsAsync("lessons/1/new-video.mp4");

        await Service.UploadVideoAsync(1, 1, VideoFile());

        Db.CourseMaterials.Single().ObjectKey.Should().Be("lessons/1/new-video.mp4");
        R2.Verify(storage => storage.DeleteAsync("lessons/1/old-video.mp4"), Times.Once);
    }

    [Fact]
    public async Task UploadVideoAsync_WhenInstructorDoesNotOwnLesson_ReturnsNullWithoutUploading()
    {
        AddInstructor(1);
        AddInstructor(2);
        AddCourse(id: 1, instructorId: 1);
        AddLesson();

        var result = await Service.UploadVideoAsync(1, 2, VideoFile());

        result.Should().BeNull();
        R2.Verify(storage => storage.UploadObjectAsync(
            It.IsAny<Stream>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string?>()), Times.Never);
    }

    [Fact]
    public async Task UploadVideoAsync_WhenExtensionIsNotAllowed_RejectsBeforeCallingR2()
    {
        AddInstructor();
        AddCourse();
        AddLesson();

        var act = () => Service.UploadVideoAsync(1, 1, VideoFile("payload.exe", "video/mp4"));

        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("Định dạng file không được hỗ trợ.");
        R2.Verify(storage => storage.UploadObjectAsync(
            It.IsAny<Stream>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string?>()), Times.Never);
    }

    [Fact]
    public async Task UploadVideoAsync_WhenFileExceeds700MiB_RejectsBeforeCallingR2()
    {
        AddInstructor();
        AddCourse();
        AddLesson();
        var oversized = new Mock<IFormFile>();
        oversized.SetupGet(file => file.FileName).Returns("large.mp4");
        oversized.SetupGet(file => file.ContentType).Returns("video/mp4");
        oversized.SetupGet(file => file.Length).Returns(700L * 1024 * 1024 + 1);

        var act = () => Service.UploadVideoAsync(1, 1, oversized.Object);

        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("Video phải có dung lượng từ 1 byte đến 700 MB.");
        R2.Verify(storage => storage.UploadObjectAsync(
            It.IsAny<Stream>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string?>()), Times.Never);
    }

    [Fact]
    public async Task CompleteVideoUploadSessionAsync_WhenR2MetadataMatches_AttachesVideoAndCompletesSession()
    {
        AddInstructor();
        AddCourse();
        AddLesson();
        R2.Setup(storage => storage.GetPresignedPutUrl(
                It.IsAny<string>(), "video/mp4", 60))
            .Returns("https://r2.example.test/signed-put");

        var created = await Service.CreateVideoUploadSessionsAsync(1, 1, new CreateVideoUploadSessionsRequest
        {
            Files = [new CreateVideoUploadSessionItemRequest
            {
                LessonId = 1,
                FileName = "bulk.mp4",
                ContentType = "video/mp4",
                Size = 4096,
            }],
        });
        var session = Db.VideoUploadSessions.Single();
        R2.Setup(storage => storage.GetObjectMetadataAsync(session.ObjectKey))
            .ReturnsAsync(((long ContentLength, string ContentType)?)(4096, "video/mp4"));

        var result = await Service.CompleteVideoUploadSessionAsync(1, created[0].SessionId, 1);

        result.Should().NotBeNull();
        result!.HasVideo.Should().BeTrue();
        session.Status.Should().Be("COMPLETED");
        session.CompletedAt.Should().NotBeNull();
        Db.CourseMaterials.Should().ContainSingle(material => material.ObjectKey == session.ObjectKey);
        TranscriptionQueue.Verify(queue => queue.EnqueueAsync(It.Is<TranscriptionJob>(job =>
            job.LessonId == 1 && job.VideoObjectKey == session.ObjectKey && job.OriginalFileName == "bulk.mp4")), Times.Once);
    }

    [Fact]
    public async Task CompleteVideoUploadSessionAsync_WhenR2SizeDoesNotMatch_RejectsAndDoesNotAttachVideo()
    {
        AddInstructor();
        AddCourse();
        AddLesson();
        R2.Setup(storage => storage.GetPresignedPutUrl(
                It.IsAny<string>(), "video/mp4", 60))
            .Returns("https://r2.example.test/signed-put");
        var created = await Service.CreateVideoUploadSessionsAsync(1, 1, new CreateVideoUploadSessionsRequest
        {
            Files = [new CreateVideoUploadSessionItemRequest
            {
                LessonId = 1,
                FileName = "bulk.mp4",
                ContentType = "video/mp4",
                Size = 4096,
            }],
        });
        var session = Db.VideoUploadSessions.Single();
        R2.Setup(storage => storage.GetObjectMetadataAsync(session.ObjectKey))
            .ReturnsAsync(((long ContentLength, string ContentType)?)(12, "video/mp4"));

        var act = () => Service.CompleteVideoUploadSessionAsync(1, created[0].SessionId, 1);

        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("Kích thước video tải lên không khớp với file đã chọn.");
        Db.CourseMaterials.Should().BeEmpty();
        session.Status.Should().Be("PENDING");
    }
}
