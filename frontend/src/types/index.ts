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