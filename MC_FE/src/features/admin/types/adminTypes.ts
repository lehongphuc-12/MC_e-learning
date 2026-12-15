
export type AdminTabType =
  | 'overview'
  | 'users'
  | 'courses'
  | 'categories'
  | 'financials'
  | 'settings'
  | 'forum'
  | 'reviews'
  | 'activity-logs'
  | 'support-requests'
  | 'reports'
  | 'monitoring';

export interface SystemMonitoringStatus {
  backend: {
    status: 'Online' | 'Offline' | string;
    uptimeMinutes: number;
    memoryUsedMb: number;
  };
  database: {
    status: 'Online' | 'Offline' | string;
    responseTimeMs: number;
  };
  aiService: {
    status: 'Online' | 'Offline' | string;
    responseTimeMs: number;
  };
  hasCriticalIssue: boolean;
}

export interface ActivityLogItem {
  id: number;
  occurredAt: string;
  category: string;
  actorUserId?: number | null;
  actorName: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  result: string;
}

export interface SupportRequestMessage {
  id: number;
  senderUserId: number;
  senderName: string;
  body: string;
  isInternalNote: boolean;
  createdAt: string;
}

export interface SupportRequest {
  id: number;
  relatedPaymentId?: number | null;
  publicCode: string;
  requesterUserId: number;
  requesterName: string;
  requesterEmail: string;
  assignedAdminId?: number | null;
  assignedAdminName?: string | null;
  category: string;
  subject: string;
  description: string;
  priority: string;
  status: string;
  resolutionNote?: string | null;
  createdAt: string;
  updatedAt: string;
  messages: SupportRequestMessage[];
}

export interface AccessExtensionRequest {
  requestId: number;
  enrollmentId: number;
  courseId: number;
  courseTitle: string;
  learnerId: number;
  learnerName: string;
  learnerEmail: string;
  expiresAt?: string | null;
  reason: string;
  status: string;
  requestedAt: string;
  grantedDays?: number | null;
}

export type UserRole = 'student' | 'instructor' | 'admin';

export type UserStatus = 'active' | 'locked' | 'pending';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  avatar?: string;
  joinedDate: string;
  coursesEnrolled?: number;
  coursesCreated?: number;
  totalSpent?: number;
  earnings?: number;
  lastActive?: string;
}

export type CourseModerationStatus =
  | 'published'
  | 'pending'
  | 'rejected'
  | 'draft'
  | 'archived';

export interface AdminCourse {
  id: string;
  title: string;
  instructorName: string;
  instructorEmail: string;
  category: string;
  price: number;
  status: CourseModerationStatus;
  rating: number;
  studentsCount: number;
  submittedDate: string;
  createdAt?: string;
  updatedAt?: string;
  submittedAt?: string;
  approvedAt?: string;
  approvedByName?: string;
  submissionNote?: string;
  featured?: boolean;
  rejectReason?: string;
  sectionsCount?: number;
  lecturesCount?: number;
}

export interface CourseGiftPolicy {
  giftCourseId: number | null;
  giftCourseTitle: string | null;
  isActive: boolean;
}

export interface CourseGiftCandidate {
  courseId: number;
  title: string;
  price: number;
  instructorName: string;
}

export interface CourseDeletionRequest {
  requestId: number;
  courseId: number;
  courseTitle: string;
  instructorId: number;
  instructorName: string;
  reason: string;
  status: string;
  requestedAt: string;
  enrollmentCount: number;
  paymentItemCount: number;
  speakingSubmissionCount: number;
  quizAttemptCount: number;
}

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  iconName: string;
  coursesCount: number;
  description: string;
  status: 'active' | 'inactive';
}

export interface CourseCategoryStat {
  categoryId: number;
  categoryName: string;
  courseCount: number;
}

export interface TopCourseStat {
  courseId: number;
  title: string;
  instructorName: string;
  enrollmentCount: number;
  revenue: number;
}

export interface KpiTrends {
  revenue7Days: number[];
  enrollments7Days: number[];
}

export interface DailyTrafficPoint {
  date: string;
  fullDate?: string;
  visits: number;
}

export interface TrafficStats {
  totalVisits: number;
  todayVisits: number;
  dailyTraffic: DailyTrafficPoint[];
}

export interface AdminStats {
  totalRevenue: number;
  revenueGrowth: number;
  totalUsers: number;
  usersGrowth: number;
  activeStudents: number;
  totalInstructors: number;
  totalCourses: number;
  coursesGrowth: number;
  pendingCourseApprovals: number;
  pendingPayoutsCount: number;
  pendingPayoutsAmount: number;
  coursesByCategory: CourseCategoryStat[];
  topCourses: TopCourseStat[];
  kpiTrends: KpiTrends;
  trafficStats: TrafficStats;
}

export interface RevenueDataPoint {
  month: string;
  revenue: number;
  enrollments: number;
}

export interface CategoryDistribution {
  name: string;
  value: number;
  color: string;
}

export interface PayoutRequest {
  id: string;
  instructorId: string;
  instructorName: string;
  instructorEmail: string;
  amount: number;
  requestedDate: string;
  status: 'pending' | 'approved' | 'rejected';
  bankName: string;
  accountNumber: string;
  accountName: string;
}

export interface SystemLog {
  id: string;
  timestamp: string;
  action: string;
  performedBy: string;
  details: string;
  type: 'info' | 'warning' | 'error' | 'success';
}

export interface PlatformSettings {
  siteName: string;
  supportEmail: string;
  maintenanceMode: boolean;
  commissionRatePercent: number;
  payoutMinimum: number;
  allowNewRegistrations: boolean;
  requireCourseApproval: boolean;
  videoAntiCheatEnabled: boolean;
}

export const defaultPlatformSettings: PlatformSettings = {
  siteName: 'MSEEK Academy',
  supportEmail: 'support@mseek.edu.vn',
  maintenanceMode: false,
  commissionRatePercent: 15,
  payoutMinimum: 1000000,
  allowNewRegistrations: true,
  requireCourseApproval: true,
  videoAntiCheatEnabled: true,
};

export const emptyAdminStats: AdminStats = {
  totalRevenue: 0,
  revenueGrowth: 0,
  totalUsers: 0,
  usersGrowth: 0,
  activeStudents: 0,
  totalInstructors: 0,
  totalCourses: 0,
  coursesGrowth: 0,
  pendingCourseApprovals: 0,
  pendingPayoutsCount: 0,
  pendingPayoutsAmount: 0,
  coursesByCategory: [],
  topCourses: [],
  kpiTrends: {
    revenue7Days: [0, 0, 0, 0, 0, 0, 0],
    enrollments7Days: [0, 0, 0, 0, 0, 0, 0],
  },
  trafficStats: {
    totalVisits: 0,
    todayVisits: 0,
    dailyTraffic: [],
  },
};
