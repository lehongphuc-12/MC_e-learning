namespace MC_BE.Features.Learning.Services.Interfaces;

/// <summary>
/// Validates whether a learner satisfies all dynamic completion requirements
/// (lessons, optional final quizzes, and optional final speaking assessments)
/// to be eligible for a course certificate.
/// </summary>
public interface ICourseCompletionValidator
{
    Task<(bool IsEligible, string? Reason)> ValidateCertificateEligibilityAsync(int learnerId, int courseId);
}
