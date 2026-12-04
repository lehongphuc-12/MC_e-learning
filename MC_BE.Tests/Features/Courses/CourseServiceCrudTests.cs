using FluentAssertions;
using MC_BE.Core.Enums;
using MC_BE.Features.Courses.DTOs;

namespace MC_BE.Tests.Features.Courses;

public sealed class CourseServiceCrudTests : CourseServiceTestBase
{
    [Fact]
    public async Task GetCourseByIdAsync_WhenCourseExists_ReturnsMappedCourse()
    {
        AddInstructor();
        AddCourse(10, 1, "MC căn bản");

        var result = await Service.GetCourseByIdAsync(10);

        result.Should().NotBeNull();
        result!.CourseId.Should().Be(10);
        result.Title.Should().Be("MC căn bản");
        result.InstructorName.Should().Be("Instructor");
    }

    [Fact]
    public async Task GetCourseByIdAsync_WhenCourseDoesNotExist_ReturnsNull()
    {
        var result = await Service.GetCourseByIdAsync(999);

        result.Should().BeNull();
    }

    [Fact]
    public async Task GetInstructorCoursesAsync_ReturnsOnlyOwnerCoursesAndAppliesSearchAndStatus()
    {
        AddInstructor(1);
        AddInstructor(2, "Other Instructor");
        AddCourse(10, 1, "MC hoạt náo", CourseStatus.DRAFT);
        AddCourse(11, 1, "MC tiệc cưới", CourseStatus.PUBLISHED);
        AddCourse(12, 2, "MC hoạt náo nâng cao", CourseStatus.DRAFT);

        var result = await Service.GetInstructorCoursesAsync(
            instructorId: 1, page: 1, limit: 10, status: "DRAFT", categoryId: null, search: "hoạt náo");

        result.Pagination.Total.Should().Be(1);
        result.Data.Should().ContainSingle();
        result.Data[0].CourseId.Should().Be(10);
    }

    [Fact]
    public async Task CreateCourseAsync_CreatesDraftWithNormalizedFreePriceAndGeneratedSlug()
    {
        AddInstructor();
        var request = new CreateCourseRequest
        {
            Title = "  MC Hoạt Náo  ",
            Description = "Khóa học thực hành",
            Price = 50_000,
            IsFree = true,
            Status = CourseStatus.PUBLISHED,
        };

        var result = await Service.CreateCourseAsync(1, request);

        result.Should().NotBeNull();
        result!.Title.Should().Be("  MC Hoạt Náo  ");
        result.Status.Should().Be(CourseStatus.DRAFT);
        result.IsFree.Should().BeTrue();
        result.Price.Should().Be(0);
        result.Slug.Should().StartWith("mc-hot-no-");

        var stored = Db.Courses.Single();
        stored.InstructorId.Should().Be(1);
        stored.Status.Should().Be(CourseStatus.DRAFT);
        stored.Price.Should().Be(0);
    }

    [Theory]
    [InlineData("")]
    [InlineData("  ")]
    [InlineData("AB")]
    public async Task CreateCourseAsync_WhenTitleIsInvalid_Throws(string title)
    {
        var act = () => Service.CreateCourseAsync(1, new CreateCourseRequest
        {
            Title = title,
            Price = 10_000,
            IsFree = false,
        });

        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("Tên khóa học phải có ít nhất 3 ký tự.");
        Db.Courses.Should().BeEmpty();
    }

    [Fact]
    public async Task UpdateCourseAsync_WhenOwnerUpdatesDraft_ChangesProvidedFieldsAndKeepsOthers()
    {
        AddInstructor();
        var course = AddCourse(10, 1, "Tên cũ");
        course.SkillTags = "MC, sân khấu";
        Db.SaveChanges();

        var result = await Service.UpdateCourseAsync(10, 1, new UpdateCourseRequest
        {
            Title = "Tên khóa học mới",
            Description = "Mô tả mới",
        });

        result.Should().NotBeNull();
        result!.Title.Should().Be("Tên khóa học mới");
        result.Description.Should().Be("Mô tả mới");
        result.SkillTags.Should().Be("MC, sân khấu");
        // GenerateSlug currently removes Vietnamese diacritics instead of transliterating them.
        result.Slug.Should().StartWith("tn-kha-hc-mi-");
    }

    [Fact]
    public async Task UpdateCourseAsync_WhenCallerIsNotOwner_ReturnsNullAndDoesNotChangeCourse()
    {
        AddInstructor(1);
        AddInstructor(2, "Other Instructor");
        AddCourse(10, 1, "Tên gốc");

        var result = await Service.UpdateCourseAsync(10, 2, new UpdateCourseRequest { Title = "Tên bị sửa" });

        result.Should().BeNull();
        (await Db.Courses.FindAsync(10))!.Title.Should().Be("Tên gốc");
    }

    [Fact]
    public async Task UpdateCourseAsync_WhenCourseIsArchived_RejectsUpdate()
    {
        AddInstructor();
        AddCourse(10, 1, "Khóa đã lưu trữ", CourseStatus.ARCHIVED);

        var act = () => Service.UpdateCourseAsync(10, 1, new UpdateCourseRequest { Title = "Tên mới" });

        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("Khóa học đã lưu trữ nên không thể chỉnh sửa hoặc gửi duyệt lại.");
    }
}
