using MC_BE.Core.Entities;
using MC_BE.Features.Learning.DTOs;
using MC_BE.Shared.Repositories.Interfaces;
using CertificateEntity = global::MC_BE.Core.Entities.Certificate;
using EnrollmentEntity = global::MC_BE.Core.Entities.Enrollment;

namespace MC_BE.Features.Learning.Services.Certificate;

/// <summary>
/// Lấy danh sách, chi tiết và xác thực chứng chỉ của học viên.
/// </summary>
public class GetCertificateService
{
    private readonly IGenericRepository<CertificateEntity> _certificateRepository;
    private readonly IGenericRepository<EnrollmentEntity> _enrollmentRepository;
    private readonly IGenericRepository<User> _userRepository;

    public GetCertificateService(
        IGenericRepository<CertificateEntity> certificateRepository,
        IGenericRepository<EnrollmentEntity> enrollmentRepository,
        IGenericRepository<User> userRepository)
    {
        _certificateRepository = certificateRepository;
        _enrollmentRepository = enrollmentRepository;
        _userRepository = userRepository;
    }

    public async Task<List<CertificateDto>> GetMyCertificatesAsync(int learnerId)
    {
        var certList = (await _certificateRepository.FindAsync(
            c => c.Enrollment.LearnerId == learnerId && c.Status == "ACTIVE",
            c => c.Enrollment)).ToList();

        var enrollmentIds = certList.Select(c => c.EnrollmentId).Distinct().ToList();
        var enrollments = await _enrollmentRepository.FindAsync(
            e => enrollmentIds.Contains(e.EnrollmentId),
            e => e.Course,
            e => e.Learner);

        var enrollmentDict = enrollments.ToDictionary(e => e.EnrollmentId);
        await AttachInstructorsAsync(_userRepository, enrollmentDict.Values);
        foreach (var cert in certList)
        {
            if (enrollmentDict.TryGetValue(cert.EnrollmentId, out var enr))
            {
                cert.Enrollment = enr;
            }
        }

        return certList.OrderByDescending(c => c.IssuedAt).Select(MapToDto).ToList();
    }

    public async Task<CertificateDto?> GetCertificateByCourseAsync(int learnerId, int courseId)
    {
        var cert = (await _certificateRepository.FindAsync(
            c => c.Enrollment.LearnerId == learnerId &&
                 c.Enrollment.CourseId == courseId &&
                 c.Status == "ACTIVE",
            c => c.Enrollment)).FirstOrDefault();

        if (cert == null) return null;

        var enrollments = (await _enrollmentRepository.FindAsync(
            e => e.EnrollmentId == cert.EnrollmentId,
            e => e.Course,
            e => e.Learner)).ToList();

        await AttachInstructorsAsync(_userRepository, enrollments);
        cert.Enrollment = enrollments.FirstOrDefault() ?? cert.Enrollment;
        return MapToDto(cert);
    }

    public async Task<CertificateDto?> GetCertificateByIdAsync(int certificateId, int? currentUserId = null)
    {
        var certificate = (await _certificateRepository.FindAsync(
            c => c.CertificateId == certificateId,
            c => c.Enrollment)).FirstOrDefault();

        if (certificate == null) return null;

        var enrollments = (await _enrollmentRepository.FindAsync(
            e => e.EnrollmentId == certificate.EnrollmentId,
            e => e.Course,
            e => e.Learner)).ToList();

        await AttachInstructorsAsync(_userRepository, enrollments);
        certificate.Enrollment = enrollments.FirstOrDefault() ?? certificate.Enrollment;

        if (currentUserId.HasValue &&
            certificate.Enrollment?.LearnerId != currentUserId.Value &&
            certificate.Enrollment?.Course?.InstructorId != currentUserId.Value)
        {
            var user = (await _userRepository.FindAsync(u => u.UserId == currentUserId.Value, u => u.Role)).FirstOrDefault();
            if (user?.Role?.RoleName != "Admin") return null;
        }

        return MapToDto(certificate);
    }

    public async Task<CertificateVerificationDto?> VerifyCertificateAsync(string code)
    {
        if (string.IsNullOrWhiteSpace(code)) return null;

        var cleanCode = code.Trim().ToUpperInvariant();
        var cert = (await _certificateRepository.FindAsync(
            c => c.CertificateCode.ToUpper() == cleanCode,
            c => c.Enrollment)).FirstOrDefault();

        if (cert == null)
        {
            return new CertificateVerificationDto
            {
                CertificateCode = cleanCode,
                LearnerName = "N/A",
                CourseTitle = "N/A",
                IssuedAt = DateTime.MinValue,
                IsValid = false,
                Status = "NOT_FOUND"
            };
        }

        var enrollments = (await _enrollmentRepository.FindAsync(
            e => e.EnrollmentId == cert.EnrollmentId,
            e => e.Course,
            e => e.Learner)).ToList();

        await AttachInstructorsAsync(_userRepository, enrollments);
        cert.Enrollment = enrollments.FirstOrDefault() ?? cert.Enrollment;

        return new CertificateVerificationDto
        {
            CertificateCode = cert.CertificateCode,
            LearnerName = cert.Enrollment?.Learner?.FullName ?? "Learner",
            CourseTitle = cert.Enrollment?.Course?.Title ?? "Course",
            InstructorName = ResolveInstructorName(cert.Enrollment?.Course?.Instructor),
            IssuedAt = cert.IssuedAt,
            IsValid = cert.Status == "ACTIVE",
            Status = cert.Status
        };
    }

    internal static async Task AttachInstructorsAsync(
        IGenericRepository<User> userRepository,
        IEnumerable<EnrollmentEntity> enrollments)
    {
        var missingInstructorIds = enrollments
            .Where(e => e.Course != null && e.Course.Instructor == null && e.Course.InstructorId > 0)
            .Select(e => e.Course.InstructorId)
            .Distinct()
            .ToList();

        if (missingInstructorIds.Count == 0) return;

        var instructors = await userRepository.FindAsync(u => missingInstructorIds.Contains(u.UserId));
        var instructorDict = instructors.ToDictionary(u => u.UserId);

        foreach (var enrollment in enrollments)
        {
            if (enrollment.Course != null &&
                enrollment.Course.Instructor == null &&
                instructorDict.TryGetValue(enrollment.Course.InstructorId, out var instructor))
            {
                enrollment.Course.Instructor = instructor;
            }
        }
    }

    public static string ResolveInstructorName(User? instructor) =>
        !string.IsNullOrWhiteSpace(instructor?.FullName)
            ? instructor.FullName.Trim()
            : string.Empty;

    public static CertificateDto MapToDto(CertificateEntity c) => new()
    {
        CertificateId = c.CertificateId,
        EnrollmentId = c.EnrollmentId,
        LearnerId = c.Enrollment?.LearnerId ?? 0,
        LearnerName = c.Enrollment?.Learner?.FullName ?? "Learner",
        CourseId = c.Enrollment?.CourseId ?? 0,
        CourseTitle = c.Enrollment?.Course?.Title ?? "Course",
        InstructorName = ResolveInstructorName(c.Enrollment?.Course?.Instructor),
        CertificateCode = c.CertificateCode,
        IssuedAt = c.IssuedAt,
        CompletionPercentage = c.CompletionPercentage,
        Grade = c.Grade,
        Status = c.Status,
        CertificateUrl = c.CertificateUrl
    };
}
