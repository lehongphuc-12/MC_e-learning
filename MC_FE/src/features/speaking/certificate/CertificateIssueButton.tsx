import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, ExternalLink } from 'lucide-react';
import { useCertificateAction } from './useCertificateAction';

interface CertificateIssueButtonProps {
  courseId: number;
  certificateId?: number | null;
  onIssuedSuccess?: () => unknown;
}

/**
 * Renders either "Xem Chứng chỉ" (if already issued) or "Cấp chứng chỉ"
 * which issues the certificate via backend API and navigates to `/certificates/:id`.
 */
export const CertificateIssueButton: React.FC<CertificateIssueButtonProps> = ({
  courseId,
  certificateId,
  onIssuedSuccess,
}) => {
  const navigate = useNavigate();

  const {
    existingCertificate,
    isIssuing,
    issueError,
    issueOrGetCertificate,
  } = useCertificateAction({
    courseId,
    onIssued: async (cert) => {
      await onIssuedSuccess?.();
      if (cert?.certificateId) {
        navigate(`/certificates/${cert.certificateId}`);
      }
    },
  });

  const resolvedCertId = certificateId || existingCertificate?.certificateId;

  if (resolvedCertId) {
    return (
      <button
        type="button"
        onClick={() => navigate(`/certificates/${resolvedCertId}`)}
        className="w-full inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-5 py-2.5 text-xs font-bold text-slate-950 shadow-md shadow-amber-500/30 hover:from-amber-300 hover:to-amber-400 transition active:scale-[0.98]"
      >
        <Award className="h-4 w-4" />
        <span>Xem Chứng chỉ</span>
        <ExternalLink className="h-3.5 w-3.5" />
      </button>
    );
  }

  return (
    <div className="w-full space-y-2">
      <button
        type="button"
        onClick={() => void issueOrGetCertificate()}
        disabled={isIssuing}
        className="w-full inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-500 transition disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <Award className="h-3.5 w-3.5" />
        <span>{isIssuing ? 'Đang cấp chứng chỉ...' : 'Cấp chứng chỉ'}</span>
      </button>
      {issueError && (
        <p className="text-[11px] font-medium text-rose-200 leading-snug">
          {issueError}
        </p>
      )}
    </div>
  );
};
