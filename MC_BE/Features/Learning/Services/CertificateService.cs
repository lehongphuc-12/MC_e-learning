using MC_BE.Features.Learning.DTOs;
using MC_BE.Features.Learning.Services.Certificate;
using MC_BE.Features.Learning.Services.Interfaces;

namespace MC_BE.Features.Learning.Services;

/// <summary>
/// Facade điều phối ICertificateService sang các service chuyên biệt trong folder Certificate/.
/// </summary>
public class CertificateService : ICertificateService
{
    private readonly GetCertificateService _getService;
    private readonly IssueCertificateService _issueService;

    public CertificateService(
        GetCertificateService getService,
        IssueCertificateService issueService)
    {
        _getService = getService;
        _issueService = issueService;
    }

    public Task<List<CertificateDto>> GetMyCertificatesAsync(int learnerId)
        => _getService.GetMyCertificatesAsync(learnerId);

    public Task<CertificateDto?> GetCertificateByCourseAsync(int learnerId, int courseId)
        => _getService.GetCertificateByCourseAsync(learnerId, courseId);

    public Task<CertificateDto?> GetCertificateByIdAsync(int certificateId, int? currentUserId = null)
        => _getService.GetCertificateByIdAsync(certificateId, currentUserId);

    public Task<CertificateDto?> IssueCertificateAsync(int learnerId, int courseId)
        => _issueService.IssueCertificateAsync(learnerId, courseId);

    public Task<CertificateVerificationDto?> VerifyCertificateAsync(string code)
        => _getService.VerifyCertificateAsync(code);
}
