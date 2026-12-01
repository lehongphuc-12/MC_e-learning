import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, Sparkles } from 'lucide-react';
import { useCertificateAction } from './useCertificateAction';
import { CertificateModal } from '../../../features/courses/components/CertificateModal';
import type { Certificate, CourseLearningProgress } from '../../../features/courses/types/learningTypes';

interface CourseCertificateActionsProps {
  courseId: number;
  courseTitle?: string;
  learnerName?: string;
  progressData?: CourseLearningProgress | null;
  completionPercentage: number;
  isCourseFullyCompleted: boolean;
  onCertificateSync?: (cert: Certificate | null) => void;
}

export const CourseCertificateActions: React.FC<CourseCertificateActionsProps> = ({
  courseId,
  courseTitle,
  learnerName = 'Học viên',
  progressData,
  completionPercentage,
  isCourseFullyCompleted,
  onCertificateSync,
}) => {
  const navigate = useNavigate();
  const [isCertModalOpen, setIsCertModalOpen] = useState(false);
  const [activeCert, setActiveCert] = useState<Certificate | null>(null);

  const canAutoFetchCertificate = Boolean(
    isCourseFullyCompleted || progressData?.certificateCode
  );

  const {
    existingCertificate: certificate,
    issueOrGetCertificate,
  } = useCertificateAction({
    courseId,
    autoFetch: canAutoFetchCertificate,
    onIssued: (cert) => {
      setActiveCert(cert);
      setIsCertModalOpen(true);
    },
  });

  useEffect(() => {
    if (certificate) {
      setActiveCert(certificate);
      onCertificateSync?.(certificate);
    }
  }, [certificate, onCertificateSync]);

  const handleOpenCertificate = async () => {
    const certToDisplay = activeCert || certificate;
    if (certToDisplay) {
      setIsCertModalOpen(true);
      return;
    }

    const issued = await issueOrGetCertificate();
    if (!issued) {
      alert('Chưa đủ điều kiện nhận chứng chỉ. Vui lòng hoàn thành tất cả bài học và bài thi cuối khóa.');
    }
  };

  const showCertificateButton = Boolean(
    isCourseFullyCompleted || certificate || progressData?.certificateCode
  );

  const showSummaryButton = Boolean(
    isCourseFullyCompleted ||
      certificate ||
      progressData?.certificateCode ||
      completionPercentage >= 100
  );

  return (
    <>
      {showCertificateButton && (
        <button
          onClick={handleOpenCertificate}
          className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-3.5 py-1.5 text-xs font-bold text-white hover:from-amber-400 hover:to-amber-500 transition-all cursor-pointer shadow-md shadow-amber-500/20"
        >
          <Award className="h-4 w-4" />
          <span>
            {certificate || progressData?.certificateCode
              ? 'Xem Chứng Chỉ'
              : 'Nhận Chứng Chỉ'}
          </span>
        </button>
      )}

      {showSummaryButton && (
        <button
          onClick={() => navigate(`/courses/${courseId}/summary`)}
          className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white hover:from-blue-500 hover:to-indigo-500 transition-all cursor-pointer shadow-md shadow-blue-500/20"
          title="Xem Báo cáo Tổng kết Hành trình Khóa học"
        >
          <Sparkles className="h-4 w-4 text-amber-300" />
          <span>Tổng kết hành trình</span>
        </button>
      )}

      <CertificateModal
        isOpen={isCertModalOpen}
        onClose={() => setIsCertModalOpen(false)}
        certificate={activeCert || certificate || null}
        courseTitle={courseTitle}
        learnerName={learnerName}
      />
    </>
  );
};
