import { useCallback, useState } from 'react';
import { certificateApi } from '../../../features/courses/api/certificateApi';
import {
  useCourseCertificate,
  useIssueCertificate,
} from '../../../features/courses/hooks/useCertificateQueries';
import type { Certificate } from '../../../features/courses/types/learningTypes';

interface UseCertificateActionOptions {
  courseId: number;
  autoFetch?: boolean;
  onIssued?: (certificate: Certificate) => void | Promise<void>;
  onError?: (message: string) => void;
}

/**
 * Encapsulates querying, issuing, and error handling for a course certificate.
 */
export function useCertificateAction({
  courseId,
  autoFetch = true,
  onIssued,
  onError,
}: UseCertificateActionOptions) {
  const { data: existingCertificate } = useCourseCertificate(courseId, autoFetch);
  const issueCertMutation = useIssueCertificate(courseId);
  const [isChecking, setIsChecking] = useState(false);
  const [issueError, setIssueError] = useState<string | null>(null);

  const clearError = useCallback(() => setIssueError(null), []);

  const issueOrGetCertificate = useCallback(async (): Promise<Certificate | null> => {
    if (!courseId || issueCertMutation.isPending || isChecking) return null;
    setIssueError(null);

    if (existingCertificate) {
      await onIssued?.(existingCertificate);
      return existingCertificate;
    }

    try {
      // Nếu không bật autoFetch, thử lấy chứng chỉ hiện có trước khi gọi cấp mới
      if (!autoFetch) {
        setIsChecking(true);
        const fetched = await certificateApi.getCertificateByCourse(courseId);
        if (fetched?.certificateId) {
          await onIssued?.(fetched);
          return fetched;
        }
      }

      const issued = await issueCertMutation.mutateAsync();
      if (issued) {
        await onIssued?.(issued);
      }
      return issued ?? null;
    } catch (err: any) {
      const message =
        err?.response?.data?.message ||
        err?.message ||
        'Chưa đủ điều kiện nhận chứng chỉ. Vui lòng hoàn thành tất cả bài học và bài thi cuối khóa.';
      setIssueError(message);
      onError?.(message);
      return null;
    } finally {
      setIsChecking(false);
    }
  }, [autoFetch, courseId, existingCertificate, isChecking, issueCertMutation, onError, onIssued]);

  return {
    existingCertificate,
    isIssuing: issueCertMutation.isPending || isChecking,
    issueError,
    clearError,
    issueOrGetCertificate,
  };
}
