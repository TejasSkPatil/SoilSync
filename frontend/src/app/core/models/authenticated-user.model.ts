export type AuthStatus =
  | 'initializing'
  | 'guest'
  | 'authenticated'
  | 'verification_pending'
  | 'expired';

export interface UserProfilePreferences {
  state: string | null;
  district: string | null;
  preferredLanguage: 'en';
  preferredAreaUnit: 'acre' | 'hectare';
  primaryCrops: string[];
}

export interface AuthenticatedUser {
  id: string;
  displayName: string;
  email: string;
  emailVerified: boolean;
  hasPassword: boolean;
  googleLinked: boolean;
  preferredAreaUnit: 'acre' | 'hectare';
  preferredLanguage: 'en';
  profile: UserProfilePreferences;
  preferences: {
    emailNotifications: boolean;
  };
  createdAt: string | null;
}

export interface ActiveSessionSummary {
  sessionRef: string;
  current: boolean;
  device: string;
  rememberMe: boolean;
  lastActiveAt: string | null;
  createdAt: string | null;
  expiresAt: string | null;
}

export interface DashboardSummary {
  statistics: {
    totalReports: number;
    completedReports: number;
    favoriteReports: number;
    reportsNeedingReview: number;
  };
  recentReports: Array<{
    reportId: string;
    title: string;
    crop: string;
    areaLabel: string;
    recommendationStatus: string;
    analyzedAt: string | null;
    favorite: boolean;
  }>;
  recentCrops: string[];
}
