import { AdminReportsTab, InstructorAssignment } from '../components/AdminReportsTab';
import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AdminLayout } from '../components/AdminLayout';
import { AdminOverviewTab } from '../components/AdminOverviewTab';
import { OverviewSkeleton } from '../components/overview/OverviewSkeleton';
import {
  addDays,
  formatApiDate,
  getIsoWeekStart,
} from '../components/overview/WeekPickerPopover';
import { AdminUsersTab } from '../components/AdminUsersTab';
import { AdminCoursesTab } from '../components/AdminCoursesTab';
import { AdminCategoriesTab } from '../components/AdminCategoriesTab';
import { AdminFinancialsTab } from '../components/AdminFinancialsTab';
import { AdminSettingsTab } from '../components/AdminSettingsTab';
import { AdminForumTab } from '../components/AdminForumTab';
import { AdminCourseReviewsTab } from '../components/AdminCourseReviewsTab';
import { AdminActivityLogsTab } from '../components/AdminActivityLogsTab';
import { AdminSupportRequestsTab } from '../components/AdminSupportRequestsTab';
import { AdminMonitoringTab } from '../components/AdminMonitoringTab';
import { UserEditModal } from '../components/modals/UserEditModal';
import { CourseReviewModal } from '../components/modals/CourseReviewModal';
import { CategoryModal } from '../components/modals/CategoryModal';

import { adminApi } from '../services/adminApi';
import {
  AdminTabType,
  AdminUser,
  AdminCourse,
  CourseDeletionRequest,
  AdminCategory,
  AdminStats,
  RevenueDataPoint,
  PayoutRequest,
  SystemLog,
  PlatformSettings,
  UserStatus,
} from '../types/adminTypes';
import { User } from '../../../types';
import { ToastType } from '../../../components/common/Toast';

interface AdminDashboardPageProps {
  currentUser: User | null;
  onLogout: () => void;
  onToast?: (title: string, desc?: string, type?: ToastType) => void;
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  currentUser,
  onLogout,
  onToast,
}) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const VALID_TABS: AdminTabType[] = [
    'overview',
    'users',
    'courses',
    'categories',
    'financials',
    'settings',
    'forum',
    'reviews',
    'activity-logs',
    'support-requests',
    'reports',
    'monitoring',
  ];
  const tabFromUrl = searchParams.get('tab') as AdminTabType | null;
  const [activeTab, setActiveTab] = useState<AdminTabType>(
    tabFromUrl && VALID_TABS.includes(tabFromUrl) ? tabFromUrl : 'overview'
  );

  const handleTabChange = (tab: AdminTabType) => {
    setActiveTab(tab);
    setSearchParams({ tab }, { replace: true });
  };

  // Data States
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [chartData, setChartData] = useState<RevenueDataPoint[]>([]);
  const [revenueYear, setRevenueYear] = useState<number>(new Date().getFullYear());
  const [revenueLoading, setRevenueLoading] = useState(false);
  const [revenueError, setRevenueError] = useState<string | null>(null);
  const [loadedRevenueYear, setLoadedRevenueYear] = useState<number | null>(null);
  const [trafficWeekStart, setTrafficWeekStart] = useState<Date>(() =>
    getIsoWeekStart(new Date())
  );
  const [trafficLoading, setTrafficLoading] = useState(false);

  const handleTrafficWeekChange = async (weekStart: Date) => {
    setTrafficWeekStart(weekStart);
    setTrafficLoading(true);
    try {
      const sunday = addDays(weekStart, 6);
      const updatedStats = await adminApi.getDashboardStats(formatApiDate(sunday));
      setStats(updatedStats);
    } catch (err) {
      console.error('Không tải được thống kê lượng truy cập theo tuần:', err);
    } finally {
      setTrafficLoading(false);
    }
  };

  const changeRevenueYear = async (year: number) => {
    if (year < 2000 || year > new Date().getFullYear() || year === revenueYear) return;
    setRevenueYear(year);
    setRevenueLoading(true);
    setRevenueError(null);
    setLoadedRevenueYear(null);
    setChartData([]); // Không giữ dữ liệu năm cũ khi đổi năm.
    try {
      const data = await adminApi.getRevenueChart(year);
      if (data.some(d => !String(d.month).endsWith(`/${year}`))) {
        throw new Error(`API không trả đúng dữ liệu năm ${year}. Kiểm tra Backend đã chạy phiên bản mới chưa.`);
      }
      setChartData(data);
      setLoadedRevenueYear(year);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setRevenueError(message);
      console.error('Không tải được biểu đồ doanh thu:', err);
    } finally {
      setRevenueLoading(false);
    }
  };
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [courses, setCourses] = useState<AdminCourse[]>([]);
  const [courseDeletionRequests, setCourseDeletionRequests] = useState<CourseDeletionRequest[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [payouts, setPayouts] = useState<PayoutRequest[]>([]);
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [settings, setSettings] = useState<PlatformSettings | null>(null);

  // Modal States
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);

  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<AdminCourse | null>(null);

  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<AdminCategory | null>(null);

  // State loading flag per tab
  const [tabLoading, setTabLoading] = useState<boolean>(false);

  // Fetch data on activeTab change or polling
  const refreshCoursesData = async () => {
    try {
      const [coursesRes, deletionRequests] = await Promise.all([
        adminApi.getCourses(),
        adminApi.getPendingCourseDeletionRequests(),
      ]);
      setCourses(coursesRes);
      setCourseDeletionRequests(deletionRequests);
    } catch (err) {
      console.error('Lỗi tự động tải danh sách khóa học:', err);
    }
  };

  const handleReviewCourseDeletion = async (requestId: number, approve: boolean, note: string) => {
    try {
      const message = await adminApi.reviewCourseDeletionRequest(requestId, approve, note);
      onToast?.(approve ? 'Đã duyệt yêu cầu xóa' : 'Đã từ chối yêu cầu', message, 'success');
      await refreshCoursesData();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Không thể xử lý yêu cầu xóa.';
      onToast?.('Không thể xử lý yêu cầu', message, 'error');
    }
  };

  useEffect(() => {
    const fetchTabData = async () => {
      // Xác định xem tab hiện tại có cần tải dữ liệu từ Backend lần đầu hay không
      let needsFetch = false;
      switch (activeTab) {
        case 'overview':
          needsFetch = !stats;
          break;
        case 'users':
          needsFetch = users.length === 0;
          break;
        case 'courses':
          needsFetch = courses.length === 0;
          break;
        case 'categories':
          needsFetch = categories.length === 0;
          break;
        case 'financials':
          needsFetch = payouts.length === 0 || !settings;
          break;
        case 'settings':
          needsFetch = !settings;
          break;
        case 'forum':
        case 'reviews':
          needsFetch = false;
          break;
      }

      if (!needsFetch) {
        // Với tab courses, nếu đã có dữ liệu thì cập nhật ngầm mà không làm nhấp nháy màn hình
        if (activeTab === 'courses') {
          refreshCoursesData();
        }
        return;
      }

      setTabLoading(true);
      try {
        switch (activeTab) {
          case 'overview':
            const [statsRes, chartRes, logsRes] = await Promise.all([
              adminApi.getDashboardStats(),
              adminApi.getRevenueChart(revenueYear),
              adminApi.getSystemLogs(),
            ]);
            setStats(statsRes);
            if (chartRes.some(d => !String(d.month).endsWith(`/${revenueYear}`))) {
              setRevenueError(`API trả dữ liệu không đúng năm ${revenueYear}.`);
              setChartData([]);
              setLoadedRevenueYear(null);
            } else {
              setChartData(chartRes);
              setLoadedRevenueYear(revenueYear);
              setRevenueError(null);
            }
            setLogs(logsRes);
            break;

          case 'users':
            const usersRes = await adminApi.getUsers();
            setUsers(usersRes);
            break;

          case 'courses':
            await refreshCoursesData();
            break;

          case 'categories':
            await refreshCategoriesData();
            break;

          case 'financials':
            const [payoutsRes, settingsRes] = await Promise.all([
              adminApi.getPayoutRequests(),
              adminApi.getPlatformSettings(),
            ]);
            setPayouts(payoutsRes);
            if (!settings) setSettings(settingsRes);
            break;

          case 'settings':
            const setRes = await adminApi.getPlatformSettings();
            setSettings(setRes);
            break;
        }
      } catch (err) {
        console.error('Lỗi tải dữ liệu cho tab:', activeTab, err);
      } finally {
        setTabLoading(false);
      }
    };

    fetchTabData();

    // Auto-polling every 10 seconds for real-time updates without F5
    const interval = setInterval(() => {
      if (activeTab === 'courses') {
        refreshCoursesData();
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [activeTab]);

  const [isUsersLoading, setIsUsersLoading] = useState(false);

  const handleRefreshUsers = async () => {
    setIsUsersLoading(true);
    try {
      const usersRes = await adminApi.getUsers();
      setUsers(usersRes);
      onToast?.('Đã làm mới', 'Đã cập nhật danh sách người dùng từ Backend thành công.', 'info');
    } catch (_) {
      onToast?.('Lỗi kết nối', 'Không thể tải dữ liệu người dùng từ Backend.', 'error');
    } finally {
      setIsUsersLoading(false);
    }
  };

  // --- Handlers for Users ---
  const handleAddUser = () => {
    setSelectedUser(null);
    setUserModalOpen(true);
  };

  const handleEditUser = (user: AdminUser) => {
    setSelectedUser(user);
    setUserModalOpen(true);
  };

  const handleSaveUser = async (updatedData: Partial<AdminUser>) => {
    if (updatedData.id) {
      // Edit backend call
      const updatedUser = await adminApi.updateUser(updatedData.id, updatedData);
      if (updatedUser) {
        setUsers((prev) =>
          prev.map((u) => (u.id === updatedData.id ? { ...u, ...updatedUser } : u))
        );
      } else {
        setUsers((prev) =>
          prev.map((u) => (u.id === updatedData.id ? { ...u, ...updatedData } : u))
        );
      }
      onToast?.('Đã cập nhật', `Cập nhật thông tin ${updatedData.name} thành công.`, 'success');
    } else {
      // Add new
      const newUser: AdminUser = {
        id: `u-${Date.now()}`,
        name: updatedData.name || 'Người dùng mới',
        email: updatedData.email || 'user@mseek.edu.vn',
        role: updatedData.role || 'student',
        status: updatedData.status || 'active',
        joinedDate: new Date().toISOString().split('T')[0],
      };
      setUsers((prev) => [newUser, ...prev]);
      onToast?.('Tạo mới thành công', `Đã thêm tài khoản ${newUser.name}.`, 'success');
    }
  };


  const handleToggleUserStatus = async (userId: string, currentStatus: UserStatus) => {
    const isLocking = currentStatus === 'active';
    const targetBEStatus = isLocking ? 'INACTIVE' : 'ACTIVE';
    const ok = await adminApi.updateUserStatus(userId, targetBEStatus);

    if (!ok) {
      onToast?.('Lỗi', 'Không thể cập nhật trạng thái tài khoản. Vui lòng thử lại.', 'error');
      return;
    }

    const targetStatus: UserStatus = isLocking ? 'locked' : 'active';
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, status: targetStatus } : u))
    );
    onToast?.(
      isLocking ? 'Đã vô hiệu hóa tài khoản' : 'Đã kích hoạt tài khoản',
      'Cập nhật quyền truy cập người dùng thành công.',
      isLocking ? 'error' : 'success'
    );
  };



  // --- Handlers for Courses ---
  const handleReviewCourse = (course: AdminCourse) => {
    setSelectedCourse(course);
    setCourseModalOpen(true);
  };

  const handleApproveCourse = async (courseId: string) => {
    await adminApi.updateCourseStatus(courseId, 'published');
    setCourses((prev) =>
      prev.map((c) => (c.id === courseId ? { ...c, status: 'published' } : c))
    );
    if (stats) {
      setStats({
        ...stats,
        pendingCourseApprovals: Math.max(0, stats.pendingCourseApprovals - 1),
        totalCourses: stats.totalCourses + 1,
      });
    }
    onToast?.('Đã phê duyệt', 'Khóa học đã được xuất bản công khai!', 'success');
  };

  const handleRejectCourse = async (courseId: string, reason: string) => {
    await adminApi.updateCourseStatus(courseId, 'rejected', reason);
    setCourses((prev) =>
      prev.map((c) =>
        c.id === courseId ? { ...c, status: 'rejected', rejectReason: reason } : c
      )
    );
    if (stats) {
      setStats({
        ...stats,
        pendingCourseApprovals: Math.max(0, stats.pendingCourseApprovals - 1),
      });
    }
    onToast?.('Đã từ chối', 'Đã gửi thông báo cho Giảng viên khắc phục.', 'info');
  };

  const handleToggleFeatured = async (courseId: string, currentFeatured: boolean) => {
    await adminApi.toggleCourseFeatured(courseId, !currentFeatured);
    setCourses((prev) =>
      prev.map((c) => (c.id === courseId ? { ...c, featured: !currentFeatured } : c))
    );
    onToast?.(
      !currentFeatured ? 'Đã đặt làm Nổi Bật' : 'Đã bỏ nhãn Nổi Bật',
      'Khóa học đã cập nhật vị trí ưu tiên.',
      'success'
    );
  };

  const handleRestoreCourse = async (courseId: string) => {
    try {
      await adminApi.restoreArchivedCourse(courseId);
      await refreshCoursesData();
      onToast?.(
        'Đã khôi phục khóa học',
        'Khóa học đã về bản nháp. Giảng viên có thể chỉnh sửa và gửi Admin duyệt lại.',
        'success'
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Không thể khôi phục khóa học.';
      onToast?.('Khôi phục thất bại', message, 'error');
    }
  };

  const refreshCategoriesData = async () => {
    try {
      const categoriesRes = await adminApi.getCategories();
      setCategories(categoriesRes);
    } catch (err) {
      console.error('Lỗi tự động tải danh mục:', err);
    }
  };

  // --- Handlers for Categories ---
  const handleAddCategory = () => {
    setSelectedCategory(null);
    setCategoryModalOpen(true);
  };

  const handleEditCategory = (category: AdminCategory) => {
    setSelectedCategory(category);
    setCategoryModalOpen(true);
  };

  const handleSaveCategory = async (catData: Partial<AdminCategory>) => {
    if (catData.id) {
      const res = await adminApi.updateCategory(catData.id, catData);
      if (res) {
        onToast?.('Đã cập nhật', `Đã sửa danh mục ${res.name}`, 'success');
      } else {
        onToast?.('Lỗi', 'Không thể cập nhật danh mục.', 'error');
      }
    } else {
      const res = await adminApi.createCategory(catData);
      if (res) {
        onToast?.('Đã thêm danh mục', `Đã tạo danh mục ${res.name}`, 'success');
      } else {
        onToast?.('Lỗi', 'Không thể tạo danh mục.', 'error');
      }
    }
    await refreshCategoriesData();
  };

  const handleToggleCategoryStatus = async (categoryId: string) => {
    const ok = await adminApi.toggleCategoryStatus(categoryId);
    if (ok) {
      onToast?.('Thành công', 'Đã cập nhật trạng thái danh mục.', 'success');
      await refreshCategoriesData();
    } else {
      onToast?.('Lỗi', 'Không thể thay đổi trạng thái danh mục.', 'error');
    }
  };

  const handleDeleteCategory = async (categoryId: string) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa hoặc ngưng hoạt động danh mục này?')) return;
    const ok = await adminApi.deleteCategory(categoryId);
    if (ok) {
      onToast?.('Thành công', 'Đã xử lý ngưng hoạt động/xóa danh mục.', 'success');
      await refreshCategoriesData();
    } else {
      onToast?.('Lỗi', 'Không thể xóa danh mục.', 'error');
    }
  };


  // --- Handlers for Financial Payouts ---
  const handleApprovePayout = (payoutId: string) => {
    setPayouts((prev) =>
      prev.map((p) => (p.id === payoutId ? { ...p, status: 'approved' } : p))
    );
    onToast?.('Thành công', 'Đã xác nhận thanh toán chuyển khoản cho Giảng viên.', 'success');
  };

  const handleRejectPayout = (payoutId: string) => {
    setPayouts((prev) =>
      prev.map((p) => (p.id === payoutId ? { ...p, status: 'rejected' } : p))
    );
    onToast?.('Đã từ chối', 'Yêu cầu rút tiền bị hủy bỏ.', 'info');
  };

  // --- Handlers for Settings ---
  const handleSaveSettings = async (newSettings: PlatformSettings) => {
    try {
      const success = await adminApi.updatePlatformSettings(newSettings);
      if (success) {
        setSettings(newSettings);
        onToast?.('Đã lưu cấu hình', 'Các thiết lập hệ thống đã được cập nhật.', 'success');
      } else {
        onToast?.('Lỗi', 'Không thể lưu cấu hình hệ thống', 'error');
      }
    } catch (error) {
      onToast?.('Lỗi', 'Có lỗi xảy ra khi lưu cấu hình', 'error');
    }
  };

  const pendingApprovalsCount = Array.isArray(courses)
    ? courses.filter((c) => c?.status === 'pending').length
    : 0;

  return (
    <AdminLayout
      activeTab={activeTab}
      onTabChange={handleTabChange}
      currentUser={currentUser}
      onNavigateHome={() => navigate('/')}
      onLogout={onLogout}
      pendingApprovalsCount={pendingApprovalsCount}
    >
      {tabLoading ? (
        activeTab === 'overview' ? (
          <OverviewSkeleton />
        ) : (
          <div role="status" aria-live="polite" aria-label="Đang tải dữ liệu" className="space-y-6">
            <div className="space-y-2">
              <div className="h-7 w-56 rounded-lg bg-[var(--admin-bg-control)] animate-pulse" />
              <div className="h-4 w-80 max-w-full rounded-lg bg-[var(--admin-bg-control)] animate-pulse" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-24 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-5 animate-pulse"
                />
              ))}
            </div>
            <div className="h-72 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] animate-pulse" />
          </div>
        )
      ) : (
        <div className="w-full min-w-0 max-w-full space-y-4 sm:space-y-6 [overflow-wrap:anywhere] max-md:space-y-3 max-md:[&>*]:min-w-0 max-md:[&>*]:max-w-full">
          {activeTab === 'overview' && stats && (
            <AdminOverviewTab
              stats={stats}
              chartData={loadedRevenueYear === revenueYear ? chartData : []}
              revenueError={revenueError}
              revenueYear={revenueYear}
              revenueLoading={revenueLoading}
              onRevenueYearChange={changeRevenueYear}
              trafficWeekStart={trafficWeekStart}
              trafficLoading={trafficLoading}
              onTrafficWeekChange={handleTrafficWeekChange}
              recentLogs={logs}
              onNavigateTab={(tab) => handleTabChange(tab)}
            />
          )}

          {activeTab === 'users' && (
            <AdminUsersTab
              users={users}
              onAddUser={handleAddUser}
              onEditUser={handleEditUser}
              onToggleStatus={handleToggleUserStatus}
              onRefresh={handleRefreshUsers}
              isLoading={isUsersLoading}
            />
          )}

          {activeTab === 'reports' && <AdminReportsTab />}
          {activeTab === 'courses' && <InstructorAssignment onSaved={refreshCoursesData} />}
          {activeTab === 'courses' && (
            <AdminCoursesTab
              courses={courses}
              deletionRequests={courseDeletionRequests}
              onReviewDeletionRequest={handleReviewCourseDeletion}
              onReviewCourse={handleReviewCourse}
              onApproveCourse={handleApproveCourse}
              onRejectCourse={handleRejectCourse}
              onToggleFeatured={handleToggleFeatured}
              onRestoreCourse={handleRestoreCourse}
              onRefresh={refreshCoursesData}
            />
          )}

          {activeTab === 'categories' && (
            <AdminCategoriesTab
              categories={categories}
              onAddCategory={handleAddCategory}
              onEditCategory={handleEditCategory}
              onToggleStatus={handleToggleCategoryStatus}
              onDeleteCategory={handleDeleteCategory}
              onRefresh={refreshCategoriesData}
              isLoading={tabLoading}
            />
          )}

          {activeTab === 'financials' && settings && (
            <AdminFinancialsTab
              payouts={payouts}
              onApprovePayout={handleApprovePayout}
              onRejectPayout={handleRejectPayout}
              commissionRate={settings.commissionRatePercent}
            />
          )}

          {activeTab === 'settings' && settings && (
            <AdminSettingsTab settings={settings} onSaveSettings={handleSaveSettings} />
          )}

          {activeTab === 'forum' && (
            <AdminForumTab onToast={onToast} />
          )}

          {activeTab === 'reviews' && (
            <AdminCourseReviewsTab onToast={onToast} />
          )}

          {activeTab === 'activity-logs' && <AdminActivityLogsTab />}
          {activeTab === 'support-requests' && <AdminSupportRequestsTab onToast={onToast} currentAdminId={Number(currentUser?.id) || 0} />}
          {activeTab === 'monitoring' && <AdminMonitoringTab />}
        </div>
      )}

      {/* Modals */}
      <UserEditModal
        isOpen={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        user={selectedUser}
        onSave={handleSaveUser}
      />

      <CourseReviewModal
        isOpen={courseModalOpen}
        onClose={() => setCourseModalOpen(false)}
        course={selectedCourse}
        onApprove={handleApproveCourse}
        onReject={handleRejectCourse}
      />

      <CategoryModal
        isOpen={categoryModalOpen}
        onClose={() => setCategoryModalOpen(false)}
        category={selectedCategory}
        onSave={handleSaveCategory}
      />
    </AdminLayout>
  );
};
