import { useQuery } from '@tanstack/react-query';
import { certificateApi } from '../../../features/courses/api/certificateApi';

export const courseCertificateQueryKey = (courseId: number) =>
  ['course-certificate', courseId] as const;

/**
 * Custom hook dùng chung để lấy chứng chỉ của học viên theo courseId.
 * - Chỉ kích hoạt khi `enabled === true` (khóa học đã hoàn thành 100% hoặc đã có mã chứng chỉ)
 * - Tắt retry để không spam request nếu server trả lỗi / 404
 * - Tắt refetchOnWindowFocus và đặt staleTime 5 phút để chống re-fetch thừa
 */
export function useCourseCertificate(courseId: number, enabled: boolean = true) {
  return useQuery({
    queryKey: courseCertificateQueryKey(courseId),
    queryFn: () => certificateApi.getCertificateByCourse(courseId),
    enabled: Boolean(enabled && courseId > 0),
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 1000 * 60 * 5,
  });
}
