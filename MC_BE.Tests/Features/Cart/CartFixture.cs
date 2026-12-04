using MC_BE.Core.DTOs;
using MC_BE.Core.Entities;
using MC_BE.Features.Courses.Services.Interfaces;
using MC_BE.Shared.Data;
using MC_BE.Shared.Services;
using MC_BE.Shared.Services.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;

namespace MC_BE.Tests.Features.Cart;

public abstract class CartFixture : IDisposable
{
    protected readonly SmartMcDbContext Db = new(new DbContextOptionsBuilder<SmartMcDbContext>().UseInMemoryDatabase(Guid.NewGuid().ToString()).ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning)).Options);
    protected readonly Mock<IPayOsService> Gateway = new();
    protected readonly Mock<ICourseCatalogService> Catalog = new();
    protected readonly Mock<ICourseGiftAccessService> Gifts = new();
    protected readonly Mock<IPayOsTransactionRecorder> Recorder = new();
    protected PaymentService Checkout => new(Db, Gateway.Object, Catalog.Object, NullLogger<PaymentService>.Instance, Gifts.Object, Recorder.Object);
    protected EnrollmentService Enrollment => new(Db, Catalog.Object, Gifts.Object);
    protected CartFixture()
    {
        Db.Users.AddRange(new User { UserId=1, FullName="Learner", Email="one@example.test" }, new User { UserId=2, FullName="Other", Email="two@example.test" });
        foreach(var id in new[]{21,22,23,24}) Db.Courses.Add(new Course { CourseId=id, InstructorId=2, Title=$"Course {id}", Slug=$"course-{id}" });
        Db.Enrollments.AddRange(new Enrollment { EnrollmentId=11,LearnerId=1,CourseId=21,Status="PENDING_PAYMENT" },new Enrollment { EnrollmentId=12,LearnerId=1,CourseId=22,Status="PENDING_PAYMENT" },new Enrollment { EnrollmentId=13,LearnerId=2,CourseId=23,Status="PENDING_PAYMENT" });
        Db.SaveChanges();
        Catalog.Setup(x=>x.GetCourseByIdAsync(It.IsAny<int>())).ReturnsAsync((int id)=>new CoursePaymentDto { CourseId=id, Title=$"Course {id}", Status="PUBLISHED", Price=id==22?150000:100000 });
        Gateway.Setup(x=>x.CreatePaymentLinkAsync(It.IsAny<MC_BE.Core.Entities.Payment>())).ReturnsAsync(new PayOsCreateResultDto { CheckoutUrl="https://example.test/checkout" });
    }
    protected void Status(int id,string status) { Db.Enrollments.Find(id)!.Status=status; Db.SaveChanges(); }
    protected MC_BE.Core.Entities.Payment SeedPayment(string status, params int[] ids)
    {
        var p=new MC_BE.Core.Entities.Payment { LearnerId=1,Status=status,PaymentMethod="PAYOS",MerchantTxnRef="123",Amount=ids.Sum(id=>id==12?150000m:100000m),CreatedAt=DateTime.UtcNow.AddDays(-1),UpdatedAt=DateTime.UtcNow.AddDays(-1),ExpiresAt=DateTime.UtcNow.AddMinutes(15) };
        foreach(var id in ids) p.Items.Add(new PaymentItem { EnrollmentId=id,CourseId=Db.Enrollments.Find(id)!.CourseId,Amount=id==12?150000:100000 });
        Db.Payments.Add(p); Db.SaveChanges(); return p;
    }
    protected Task<ApiResponse<CreatePaymentResponseDto>> Pay(params int[] ids)=>Checkout.CreateCartPaymentAsync(1,ids,"127.0.0.1");
    public void Dispose()=>Db.Dispose();
}
