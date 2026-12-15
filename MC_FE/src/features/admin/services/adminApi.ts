import { request } from '../../../services/api';
import {
  AdminStats,
  AdminUser,
  AdminCourse,
  CourseDeletionRequest,
  AdminCategory,
  PayoutRequest,
  SystemLog,
  PlatformSettings,
  CourseGiftPolicy,
  CourseGiftCandidate,
  UserRole,
  CourseModerationStatus,
  RevenueDataPoint,
  defaultPlatformSettings,
  emptyAdminStats,
  AccessExtensionRequest,
  ActivityLogItem,
  SupportRequest,
  SystemMonitoringStatus,
} from '../types/adminTypes';

export const adminApi = {
  async getSystemMonitoring(): Promise<SystemMonitoringStatus> {
    const res = await request<{ success: boolean; data: SystemMonitoringStatus }>('/admin/system-monitoring');
    return res.data;
  },
  async getActivityLogs(page = 1, pageSize = 25, category?: string, search?: string) {
    const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (category) query.set('category', category);
    if (search) query.set('search', search);
    const res = await request<{ success: boolean; data: { items: ActivityLogItem[]; page: number; pageSize: number; totalItems: number; totalPages: number } }>(`/admin/activity-logs?${query}`);
    return res.data;
  },
  async getSupportRequests(page = 1, status = '', search = '') {
    const query = new URLSearchParams({ page: String(page), pageSize: '20' });
    if (status) query.set('status', status);
    if (search) query.set('search', search);
    const res = await request<{ success: boolean; data: { items: SupportRequest[]; page: number; pageSize: number; totalItems: number; totalPages: number } }>(`/admin/support-requests?${query}`);
    return res.data;
  },
  async getSupportRequest(id: number) {
    const res = await request<{ success: boolean; data: SupportRequest }>(`/admin/support-requests/${id}`);
    return res.data;
  },
  async updateSupportRequest(id: number, data: { status: string; resolutionNote?: string; assignedAdminId: number | null }) {
    await request(`/admin/support-requests/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  },
  async replySupportRequest(id: number, body: string, isInternalNote: boolean) {
    await request(`/admin/support-requests/${id}/messages`, { method: 'POST', body: JSON.stringify({ body, isInternalNote }) });
  },
  async getPendingAccessExtensions(): Promise<AccessExtensionRequest[]> {
    const res = await request<{ success: boolean; data: AccessExtensionRequest[] }>('/enrollments/access-extensions/pending');
    return res.data ?? [];
  },

  async decideAccessExtension(requestId: number, approve: boolean, grantedDays: number, decisionNote: string): Promise<void> {
    await request(`/enrollments/access-extensions/${requestId}/${approve ? 'approve' : 'reject'}`, {
      method: 'POST', body: JSON.stringify({ grantedDays, decisionNote }),
    });
  },
  async getCourseGiftPolicy(): Promise<CourseGiftPolicy> {
    const res = await request<{ success: boolean; data: CourseGiftPolicy }>('/admin/courses/gift-policy');
    return res.data ?? { giftCourseId: null, giftCourseTitle: null, isActive: false };
  },

  async getCourseGiftCandidates(): Promise<CourseGiftCandidate[]> {
    const res = await request<{ success: boolean; data: { items: CourseGiftCandidate[] } }>('/admin/courses/gift-candidates?page=1&pageSize=100');
    return res.data?.items ?? [];
  },

  async updateCourseGiftPolicy(policy: Pick<CourseGiftPolicy, 'giftCourseId' | 'isActive'>): Promise<CourseGiftPolicy> {
    const res = await request<{ success: boolean; data: CourseGiftPolicy }>('/admin/courses/gift-policy', {
      method: 'PUT',
      body: JSON.stringify(policy),
    });
    if (!res.success || !res.data) throw new Error('Không thể lưu chính sách khóa học tặng.');
    return res.data;
  },

  async getPendingCourseDeletionRequests(): Promise<CourseDeletionRequest[]> {
    const response = await request<{ success: boolean; data: { items: CourseDeletionRequest[] } }>(
      '/admin/courses/deletion-requests?page=1&pageSize=100'
    );
    return response.data?.items ?? [];
  },

  async reviewCourseDeletionRequest(requestId: number, approve: boolean, adminNote: string): Promise<string> {
    const response = await request<{ success: boolean; message?: string; data: { message?: string } }>(
      `/admin/courses/deletion-requests/${requestId}/${approve ? 'approve' : 'reject'}`,
      { method: 'POST', body: JSON.stringify({ adminNote }) }
    );
    return response.data?.message ?? response.message ?? (approve ? 'Đã xử lý yêu cầu xóa.' : 'Đã từ chối yêu cầu.');
  },

  async getDashboardStats(trafficEndDate?: string): Promise<AdminStats> {
    try {
      const url = `/admin/stats${trafficEndDate ? `?trafficEndDate=${encodeURIComponent(trafficEndDate)}` : ''}`;
      const res = await request<{ success: boolean; data: any }>(url);
      if (res && res.success && res.data) {
        return {
          totalRevenue: Number(res.data.totalRevenue) || 0,
          revenueGrowth: Number(res.data.revenueGrowth) || 0,
          totalUsers: Number(res.data.totalUsers) || 0,
          usersGrowth: Number(res.data.usersGrowth) || 0,
          activeStudents: Number(res.data.activeStudents) || 0,
          totalInstructors: Number(res.data.totalInstructors) || 0,
          totalCourses: Number(res.data.totalCourses) || 0,
          coursesGrowth: Number(res.data.coursesGrowth) || 0,
          pendingCourseApprovals: Number(res.data.pendingCourseApprovals) || 0,
          pendingPayoutsCount: Number(res.data.pendingPayoutsCount) || 0,
          pendingPayoutsAmount: Number(res.data.pendingPayoutsAmount) || 0,
          coursesByCategory: Array.isArray(res.data.coursesByCategory)
            ? res.data.coursesByCategory.map((c: any) => ({
                categoryId: Number(c.categoryId) || 0,
                categoryName: String(c.categoryName || 'Chưa phân loại'),
                courseCount: Number(c.courseCount) || 0,
              }))
            : [],
          topCourses: Array.isArray(res.data.topCourses)
            ? res.data.topCourses.map((c: any) => ({
                courseId: Number(c.courseId) || 0,
                title: String(c.title || ''),
                instructorName: String(c.instructorName || 'Giảng viên'),
                enrollmentCount: Number(c.enrollmentCount) || 0,
                revenue: Number(c.revenue) || 0,
              }))
            : [],
          kpiTrends: {
            revenue7Days: Array.isArray(res.data.kpiTrends?.revenue7Days)
              ? res.data.kpiTrends.revenue7Days.map((v: any) => Number(v) || 0)
              : [0, 0, 0, 0, 0, 0, 0],
            enrollments7Days: Array.isArray(res.data.kpiTrends?.enrollments7Days)
              ? res.data.kpiTrends.enrollments7Days.map((v: any) => Number(v) || 0)
              : [0, 0, 0, 0, 0, 0, 0],
          },
          trafficStats: {
            totalVisits: Number(res.data.trafficStats?.totalVisits) || 0,
            todayVisits: Number(res.data.trafficStats?.todayVisits) || 0,
            dailyTraffic: Array.isArray(res.data.trafficStats?.dailyTraffic)
              ? res.data.trafficStats.dailyTraffic.map((d: any) => ({
                  date: String(d.date || ''),
                  fullDate: d.fullDate ? String(d.fullDate) : undefined,
                  visits: Number(d.visits) || 0,
                }))
              : [],
          },
        };
      }
    } catch (_) {}
    return { ...emptyAdminStats };
  },

  async getRevenueChart(year?: number): Promise<RevenueDataPoint[]> {
    const url = `/admin/stats/revenue-chart${year !== undefined ? `?year=${year}` : ''}`;
    const res = await request<{ success: boolean; data: RevenueDataPoint[] }>(url);
    if (!res?.success || !Array.isArray(res.data)) {
      throw new Error(`API doanh thu không trả dữ liệu hợp lệ: ${url}`);
    }
    return res.data;
  },

  // Users
  async getUsers(): Promise<AdminUser[]> {
    try {
      const res = await request<{ success: boolean; data: any }>('/admin/users');
      if (res && res.success) {
        const rawData = res.data;
        const rawList: any[] = Array.isArray(rawData)
          ? rawData
          : Array.isArray(rawData?.data)
          ? rawData.data
          : Array.isArray(rawData?.users)
          ? rawData.users
          : [];

        return rawList.map((u: any) => ({
          id: String(u.userId || u.id || ''),
          name: u.fullName || u.name || 'Người dùng',
          email: u.email || '',
          role: (String(u.role).toLowerCase() === 'admin' ? 'admin' : String(u.role).toLowerCase() === 'instructor' ? 'instructor' : 'student') as UserRole,
          status: (String(u.status).toLowerCase() === 'inactive' || String(u.status).toLowerCase() === 'locked') ? 'locked' : 'active',
          avatar: u.avatar || u.avatarUrl,
          joinedDate: u.joinedDate || u.createdAt?.split('T')[0] || new Date().toISOString().split('T')[0],
          coursesEnrolled: Number(u.coursesEnrolled) || 0,
          coursesCreated: Number(u.coursesCreated) || 0,
          totalSpent: Number(u.totalSpent) || 0,
          earnings: Number(u.earnings) || 0,
          lastActive: u.lastActive || 'Chưa có',
        }));
      }
    } catch (err) {
      console.error('Lỗi tải danh sách người dùng:', err);
    }
    return [];
  },

  async updateUserStatus(userId: string, targetStatus: 'ACTIVE' | 'INACTIVE'): Promise<boolean> {
    try {
      await request(`/admin/users/${userId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: targetStatus }),
      });
      return true;
    } catch (err) {
      console.error('Failed to update user status:', err);
      return false;
    }
  },

  async updateUser(userId: string, data: Partial<AdminUser>): Promise<AdminUser | null> {
    try {
      const res = await request<{ success: boolean; data: AdminUser }>(`/admin/users/${userId}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
      if (res.success && res.data) return res.data;
    } catch (err) {
      console.error('Failed to update user:', err);
    }
    return null;
  },

  async updateUserRole(userId: string, newRole: UserRole): Promise<boolean> {
    try {
      await request(`/admin/users/${userId}`, {
        method: 'PUT',
        body: JSON.stringify({ role: newRole }),
      });
      return true;
    } catch (err) {
      console.error('Failed to update user role:', err);
      return false;
    }
  },

  // Courses
  async getCourses(): Promise<AdminCourse[]> {
    try {
      const fetchPage = (page: number) => request<{ success: boolean; data: any }>(`/admin/courses?page=${page}&limit=100`);
      const firstPage = await fetchPage(1);
      if (firstPage?.success) {
        const firstData = firstPage.data;
        const totalPages = Math.max(1, Number(firstData?.pagination?.totalPages ?? firstData?.meta?.totalPages ?? 1));
        const allPages = [firstPage];
        for (let startPage = 2; startPage <= totalPages; startPage += 5) {
          const endPage = Math.min(startPage + 4, totalPages);
          const batch = await Promise.all(Array.from({ length: endPage - startPage + 1 }, (_, index) => fetchPage(startPage + index)));
          allPages.push(...batch.filter(page => page?.success));
        }
        const rawList: any[] = allPages.flatMap(page => {
          const rawData = page.data;
          if (Array.isArray(rawData)) return rawData;
          if (Array.isArray(rawData?.data)) return rawData.data;
          if (Array.isArray(rawData?.items)) return rawData.items;
          return [];
        });

        return rawList.map((c: any) => {
          let moderationStatus: CourseModerationStatus = 'draft';
          const st = String(c.status || '').toUpperCase();
          if (st === 'PUBLISHED') moderationStatus = 'published';
          else if (st === 'PENDING_APPROVAL' || st === 'PENDING') moderationStatus = 'pending';
          else if (st === 'REJECTED') moderationStatus = 'rejected';
          else if (st === 'ARCHIVED') moderationStatus = 'archived';

          return {
            id: String(c.courseId || c.id || Date.now()),
            title: c.title || 'Khóa học',
            instructorName: c.instructorName || 'Giảng viên',
            instructorEmail: c.instructorEmail || '',
            category: c.categoryName || c.category || 'Chưa phân loại',
            price: Number(c.price) || 0,
            status: moderationStatus,
            rating: Number(c.rating) || 5.0,
            studentsCount: Number(c.studentsCount) || 0,
            submittedDate: c.submittedAt || c.createdAt || new Date().toISOString(),
            createdAt: c.createdAt,
            updatedAt: c.updatedAt,
            submittedAt: c.submittedAt,
            approvedAt: c.approvedAt,
            approvedByName: c.approvedByName,
            submissionNote: c.submissionNote,
            rejectReason: c.rejectionReason || c.rejectReason,
          };
        });
      }
    } catch (err) {
      console.error('Lỗi tải danh sách khóa học Admin:', err);
    }
    return [];
  },

  async updateCourseStatus(courseId: string, status: CourseModerationStatus, reason?: string): Promise<boolean> {
    try {
      if (status === 'published') {
        await request(`/admin/courses/${courseId}/approve`, { method: 'POST' });
      } else if (status === 'rejected') {
        await request(`/admin/courses/${courseId}/reject`, {
          method: 'POST',
          body: JSON.stringify({ reason: reason || 'Nội dung chưa đạt yêu cầu' }),
        });
      } else {
        await request(`/admin/courses/${courseId}/moderation`, {
          method: 'PUT',
          body: JSON.stringify({ status, reason }),
        });
      }
      return true;
    } catch (err) {
      console.error('Failed to update course status:', err);
      return false;
    }
  },

  async restoreArchivedCourse(courseId: string): Promise<boolean> {
    try {
      await request(`/admin/courses/${courseId}/restore`, { method: 'POST' });
      return true;
    } catch (err) {
      console.error('Failed to restore archived course:', err);
      throw err;
    }
  },

  async approveCourse(courseId: string | number): Promise<boolean> {
    try {
      await request(`/admin/courses/${courseId}/approve`, { method: 'POST' });
      return true;
    } catch (err) {
      console.error('Failed to approve course:', err);
      return false;
    }
  },

  async rejectCourse(courseId: string | number, reason: string): Promise<boolean> {
    try {
      await request(`/admin/courses/${courseId}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      });
      return true;
    } catch (err) {
      console.error('Failed to reject course:', err);
      return false;
    }
  },

  async toggleCourseFeatured(courseId: string, featured: boolean): Promise<boolean> {
    try {
      await request(`/admin/courses/${courseId}/featured`, {
        method: 'PUT',
        body: JSON.stringify({ featured }),
      });
      return true;
    } catch (err) {
      console.error('Failed to toggle course featured:', err);
      return false;
    }
  },

  // Categories
  async getCategories(): Promise<AdminCategory[]> {
    try {
      const res = await request<{ success: boolean; data: any }>('/admin/categories');
      if (res && res.success) {
        const rawData = res.data;
        const rawList: any[] = Array.isArray(rawData)
          ? rawData
          : Array.isArray(rawData?.data)
          ? rawData.data
          : [];

        return rawList.map((cat: any) => {
          const nameStr = cat.categoryName || cat.name || '';
          const statusStr = String(cat.status || 'ACTIVE').toUpperCase();

          return {
            id: String(cat.categoryId || cat.id || Date.now()),
            name: nameStr,
            slug: cat.slug || nameStr.toLowerCase().replace(/\s+/g, '-'),
            iconName: cat.iconName || 'Mic',
            coursesCount: Number(cat.coursesCount) || 0,
            description: cat.description || '',
            status: statusStr === 'INACTIVE' ? 'inactive' : 'active',
          };
        });
      }
    } catch (err) {
      console.error('Lỗi tải danh mục từ Backend:', err);
    }
    return [];
  },

  async createCategory(data: Partial<AdminCategory>): Promise<AdminCategory | null> {
    try {
      const res = await request<{ success: boolean; data: any }>('/admin/categories', {
        method: 'POST',
        body: JSON.stringify({
          categoryName: data.name,
          description: data.description || '',
          status: data.status === 'inactive' ? 'INACTIVE' : 'ACTIVE',
        }),
      });

      if (res.success && res.data) {
        const cat = res.data;
        const nameStr = cat.categoryName || data.name || '';
        return {
          id: String(cat.categoryId),
          name: nameStr,
          slug: cat.slug || nameStr.toLowerCase().replace(/\s+/g, '-'),
          iconName: data.iconName || 'Code',
          coursesCount: Number(cat.coursesCount) || 0,
          description: cat.description || '',
          status: String(cat.status).toUpperCase() === 'INACTIVE' ? 'inactive' : 'active',
        };
      }
    } catch (err) {
      console.error('Lỗi tạo danh mục:', err);
    }
    return null;
  },

  async updateCategory(id: string | number, data: Partial<AdminCategory>): Promise<AdminCategory | null> {
    try {
      const res = await request<{ success: boolean; data: any }>(`/admin/categories/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          categoryName: data.name,
          description: data.description || '',
          status: data.status === 'inactive' ? 'INACTIVE' : 'ACTIVE',
        }),
      });

      if (res.success && res.data) {
        const cat = res.data;
        const nameStr = cat.categoryName || data.name || '';
        return {
          id: String(cat.categoryId),
          name: nameStr,
          slug: cat.slug || nameStr.toLowerCase().replace(/\s+/g, '-'),
          iconName: data.iconName || 'Code',
          coursesCount: Number(cat.coursesCount) || 0,
          description: cat.description || '',
          status: String(cat.status).toUpperCase() === 'INACTIVE' ? 'inactive' : 'active',
        };
      }
    } catch (err) {
      console.error('Lỗi cập nhật danh mục:', err);
    }
    return null;
  },

  async deleteCategory(id: string | number): Promise<boolean> {
    try {
      const res = await request<{ success: boolean }>(`/admin/categories/${id}`, {
        method: 'DELETE',
      });
      return res.success;
    } catch (err) {
      console.error('Lỗi xóa danh mục:', err);
      return false;
    }
  },

  async toggleCategoryStatus(id: string | number): Promise<boolean> {
    try {
      const res = await request<{ success: boolean }>(`/admin/categories/${id}/status`, {
        method: 'PUT',
      });
      return res.success;
    } catch (err) {
      console.error('Lỗi đổi trạng thái danh mục:', err);
      return false;
    }
  },


  async getPayoutRequests(): Promise<PayoutRequest[]> {
    try {
      const res = await request<{ success: boolean; data: PayoutRequest[] }>('/admin/payouts');
      if (res && res.success && Array.isArray(res.data)) return res.data;
    } catch (_) {}
    return [];
  },

  async getSystemLogs(): Promise<SystemLog[]> {
    try {
      const res = await request<{ success: boolean; data: SystemLog[] }>('/admin/logs');
      if (res && res.success && Array.isArray(res.data)) return res.data;
    } catch (_) {}
    return [];
  },

  async getPlatformSettings(): Promise<PlatformSettings> {
    try {
      const res = await request<{ success: boolean; data: PlatformSettings }>('/admin/settings');
      if (res.success && res.data) {
        localStorage.setItem('mseek_maintenance_mode', JSON.stringify(res.data.maintenanceMode));
        return res.data;
      }
    } catch (err) {
      console.error('Failed to get platform settings:', err);
    }
    return defaultPlatformSettings;
  },

  async updatePlatformSettings(settings: PlatformSettings): Promise<boolean> {
    try {
      const res = await request<{ success: boolean }>('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settings),
      });
      localStorage.setItem('mseek_maintenance_mode', JSON.stringify(settings.maintenanceMode));
      window.dispatchEvent(new Event('mseek_settings_changed'));
      return res.success;
    } catch (err) {
      console.error('Failed to update platform settings:', err);
      return false;
    }
  },

  async getPublicSettings(): Promise<PlatformSettings> {
    try {
      const res = await request<{ success: boolean; data: PlatformSettings }>('/system/settings');
      if (res.success && res.data) {
        localStorage.setItem('mseek_maintenance_mode', JSON.stringify(res.data.maintenanceMode));
        return res.data;
      }
    } catch (_) {
      // Fallback
    }
    const cached = localStorage.getItem('mseek_maintenance_mode');
    if (cached !== null) {
      return { ...defaultPlatformSettings, maintenanceMode: JSON.parse(cached) };
    }
    return defaultPlatformSettings;
  },
};
