export type Direction = 'HIGHER_IS_BETTER' | 'LOWER_IS_BETTER';
export type AimStatus = 'ACTIVE' | 'ACHIEVED' | 'PAUSED';

export interface User {
  id: string;
  name: string;
  email: string;
  bio?: string | null;
  dateOfBirth?: string | null;
  gender?: string | null;
  heightCm?: number | null;
  weightKg?: number | null;
  avatarUrl?: string | null;
  isPrivate: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AthleteSport {
  id: string;
  userId: string;
  name: string;
  category: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Aim {
  id: string;
  userId: string;
  sportId: string;
  title: string;
  metricName: string;
  unit: string;
  direction: Direction;
  baselineValue: number;
  targetValue: number;
  currentBestValue: number;
  deadline?: string | null;
  status: AimStatus;
  progressPercent: number;
  isAchieved: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CustomFieldDefinition {
  name: string;
  unit?: string;
  type: 'number' | 'text' | 'boolean';
}

export interface WorkoutType {
  id: string;
  userId: string;
  sportId: string;
  linkedAimId?: string | null;
  name: string;
  description?: string | null;
  primaryMetricName: string;
  primaryMetricUnit: string;
  direction: Direction;
  customFields?: CustomFieldDefinition[] | null;
  createdAt: string;
  updatedAt: string;
  linkedAim?: Aim | null;
}

export interface WorkoutLog {
  id: string;
  userId: string;
  sportId: string;
  workoutTypeId: string;
  performedAt: string;
  primaryValue: number;
  customValues?: Record<string, string | number | boolean> | null;
  durationMinutes: number;
  rpe: number;
  trainingLoad: number;
  isPersonalBest: boolean;
  notes?: string | null;
  workoutType?: WorkoutType;
  createdAt: string;
}

export interface DailyReadiness {
  date: string;
  readinessScore: number;
  suggestedIntensity: 'REST' | 'LIGHT' | 'MODERATE' | 'HARD' | 'MAX';
  guidelineMessage: string;
  fatigueScore: number;
  acwrZone: string;
  acwrValue: number;
  aimUrgency: 'LOW' | 'MEDIUM' | 'HIGH';
  breakdown: {
    yesterdayRpe: number;
    yesterdayDuration: number;
    yesterdayPbHit: boolean;
    activeAimCount: number;
  };
}

export interface ACWRAnalytics {
  acuteLoad: number;
  chronicLoad: number;
  acwr: number;
  zone: 'UNDER_TRAINING' | 'OPTIMAL' | 'CAUTION' | 'DANGER_SPIKE';
  zoneColor: string;
  isSpikeAlert: boolean;
  monotony: number;
  strain: number;
  recommendation: string;
}

export interface HeatmapDay {
  date: string;
  sessionCount: number;
  totalLoad: number;
  hasPb: boolean;
}

export interface ConsistencyData {
  currentStreak: number;
  activeDays7d: number;
  activeDays28d: number;
  weeklyFrequency: number;
  consistencyScore: number;
  heatmapData: HeatmapDay[];
}

export interface PbTimelineEntry {
  logId: string;
  performedAt: string;
  value: number;
  unit: string;
  improvementDelta: number;
  durationMinutes: number;
  rpe: number;
}

export interface TrendPoint {
  id: string;
  date: string;
  value: number;
  rpe: number;
  duration: number;
  trainingLoad: number;
  isPb: boolean;
}

export interface WorkoutSheetData {
  workoutType: WorkoutType;
  currentBest: number | null;
  firstRecord: number | null;
  improvementPercent: number;
  totalSessions: number;
  efficiencyIndex: number;
  trend: TrendPoint[];
  pbTimeline: PbTimelineEntry[];
  logs: WorkoutLog[];
}

export interface AimProgressReport {
  aimId: string;
  title: string;
  metricName: string;
  unit: string;
  direction: Direction;
  baselineValue: number;
  targetValue: number;
  currentBestValue: number;
  progressPercent: number;
  daysRemaining: number | null;
  requiredRatePerWeek: number | null;
  status: AimStatus;
  isAchieved: boolean;
}

export interface Achievement {
  id: string;
  userId: string;
  sportId: string;
  title: string;
  competitionName: string;
  level: string;
  eventDate: string;
  positionOrMedal?: string | null;
  officialRecordValue?: string | null;
  certificateUrl?: string | null;
  certificatePublicId?: string | null;
  notes?: string | null;
  createdAt: string;
}

export interface VerifiedPb {
  workoutTypeId: string;
  workoutName: string;
  primaryMetricName: string;
  primaryMetricUnit: string;
  direction: Direction;
  bestValue: number;
  performedAt: string;
}

export interface DigitalResumeData {
  athlete: User;
  sports: AthleteSport[];
  activeSport: AthleteSport;
  verifiedPersonalBests: VerifiedPb[];
  achievements: Achievement[];
  aims: Aim[];
  consistency?: {
    weeklyFrequency: number;
    currentStreak: number;
    longestStreak: number;
    activeDaysLast28: number;
  } | null;
  trainingConsistency?: {
    activeDays28d: number;
    totalLoad28d: number;
    weeklyFrequency: number;
  };
}