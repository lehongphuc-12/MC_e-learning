using MC_BE.Core.Entities;
using MC_BE.Features.Courses.Services.Interfaces;
using MC_BE.Features.Learning.DTOs;
using MC_BE.Shared.Repositories.Interfaces;
using CertificateEntity = global::MC_BE.Core.Entities.Certificate;
using EnrollmentEntity = global::MC_BE.Core.Entities.Enrollment;

namespace MC_BE.Features.Learning.Services.Certificate;

/// <summary>
/// Cấp phát và lưu trữ chứng chỉ hoàn thành khóa học mới.
/// </summary>
public class IssueCertificateService
{
    private readonly IGenericRepository<CertificateEntity> _certificateRepository;
    private readonly IGenericRepository<EnrollmentEntity> _enrollmentRepository;
    private readonly IGenericRepository<User> _userRepository;
    private readonly IUnitOfWork _unitOfWork;
    private readonly ICourseGiftAccessService _courseGiftAccess;
    private readonly CheckCertificateEligibilityService _eligibilityService;

    public IssueCertificateService(
        IGenericRepository<CertificateEntity> certificateRepository,
        IGenericRepository<EnrollmentEntity> enrollmentRepository,
        IGenericRepository<User> userRepository,
        IUnitOfWork unitOfWork,
        ICourseGiftAccessService courseGiftAccess,
        CheckCertificateEligibilityService eligibilityService)
    {
        _certificateRepository = certificateRepository;
        _enrollmentRepository = enrollmentRepository;
        _userRepository = userRepository;
        _unitOfWork = unitOfWork;
        _courseGiftAccess = courseGiftAccess;
        _eligibilityService = eligibilityService;
    }

    public async Task<CertificateDto?> IssueCertificateAsync(int learnerId, int courseId)
    {
        var enrollment = (await _enrollmentRepository.FindAsync(
            e => e.LearnerId == learnerId && e.CourseId == courseId,
            e => e.Course,
            e => e.Learner)).FirstOrDefault();

        if (enrollment == null)
        {
            throw new ArgumentException("Learner is not enrolled in this course.");
        }

        await GetCertificateService.AttachInstructorsAsync(_userRepository, new[] { enrollment });

        var existingCert = (await _certificateRepository.FindAsync(
            c => c.EnrollmentId == enrollment.EnrollmentId)).FirstOrDefault();

        if (existingCert != null)
        {
            existingCert.Enrollment = enrollment;
            return GetCertificateService.MapToDto(existingCert);
        }

        await _eligibilityService.EnsureEligibleAsync(learnerId, courseId, enrollment);

        var certificate = new CertificateEntity
        {
            EnrollmentId = enrollment.EnrollmentId,
            CertificateCode = GenerateUniqueCertificateCode(),
            IssuedAt = DateTime.UtcNow,
            CompletionPercentage = 100.00m,
            Grade = "EXCELLENT",
            Status = "ACTIVE"
        };

        await _certificateRepository.AddAsync(certificate);
        await _courseGiftAccess.RevokeGiftGrantsForCompletedEnrollmentAsync(enrollment.EnrollmentId, DateTime.UtcNow);
        await _unitOfWork.SaveChangesAsync();

        certificate.Enrollment = enrollment;
        return GetCertificateService.MapToDto(certificate);
    }

    private static string GenerateUniqueCertificateCode()
    {
        var year = DateTime.UtcNow.Year;
        var randomPart = Guid.NewGuid().ToString("N")[..8].ToUpper();
        return $"CERT-{year}-{randomPart}";
    }
}
