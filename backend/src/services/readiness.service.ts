import { prisma } from '../config/db';
import { getLoadAnalytics } from './sports-science.service';
import { getAllAimProgress } from './aim-progress.service';

export interface ReadinessResult {
  readinessScore: number; // 1 (Rest) to 10 (Go All Out)
  guideline: string;
  suggestedIntensity: 'REST' | 'LIGHT' | 'MODERATE' | 'HARD' | 'MAX';
  reasons: string[];
  yesterdaySummary: {
    hadSession: boolean;
    totalLoad: number;
    maxRPE: number;
    wasPB: boolean;
    sessionCount: number;
  };
  loadStatus: {
    acwr: number;
    zone: string;
  };
  aimUrgency: {
    activeAims: number;
    mostUrgentAim: string | null;
    daysToDeadline: number | null;
    progressPercent: number | null;
  };
}

export const getDailyReadiness = async (
  userId: string,
  sportId?: string
): Promise<ReadinessResult> => {
  const reasons: string[] = [];
  let readinessScore = 7; // Start at moderate-high (default fresh)

  // ==========================================
  // 1. YESTERDAY'S FATIGUE CHECK
  // ==========================================
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  yesterday.setHours(0, 0, 0, 0);

  const yesterdayEnd = new Date(yesterday);
  yesterdayEnd.setHours(23, 59, 59, 999);

  const yesterdayLogs = await prisma.workoutLog.findMany({
    where: {
      userId,
      ...(sportId ? { sportId } : {}),
      performedAt: { gte: yesterday, lte: yesterdayEnd },
    },
    select: {
      trainingLoad: true,
      rpe: true,
      isPersonalBest: true,
      durationMinutes: true,
    },
  });

  const hadSession = yesterdayLogs.length > 0;
  const totalLoad = yesterdayLogs.reduce((s, l) => s + l.trainingLoad, 0);
  const maxRPE = hadSession ? Math.max(...yesterdayLogs.map((l) => l.rpe)) : 0;
  const wasPB = yesterdayLogs.some((l) => l.isPersonalBest);
  const sessionCount = yesterdayLogs.length;

  const yesterdaySummary = { hadSession, totalLoad, maxRPE, wasPB, sessionCount };

  if (hadSession) {
    if (maxRPE >= 9) {
      readinessScore -= 3;
      reasons.push('Kal ka session bohot intense tha (RPE 9+). Muscles ko recover hone de.');
    } else if (maxRPE >= 7) {
      readinessScore -= 1.5;
      reasons.push('Kal moderate-hard session tha. Aaj thoda easy rakh.');
    }

    if (wasPB) {
      readinessScore -= 1;
      reasons.push('Kal Personal Best toda tha! Body pe extra stress pada hai.');
    }

    if (sessionCount >= 2) {
      readinessScore -= 1;
      reasons.push('Kal double session tha. Recovery zaroori hai.');
    }
  } else {
    readinessScore += 0.5;
    reasons.push('Kal rest tha — body fresh hai.');
  }

  // ==========================================
  // 2. ACWR LOAD STATUS
  // ==========================================
  const loadAnalytics = await getLoadAnalytics(userId, sportId);
  const { acwr, acwrZone } = loadAnalytics;

  const loadStatus = { acwr, zone: acwrZone };

  if (acwrZone === 'DANGER') {
    readinessScore -= 3;
    reasons.push(`⚠️ ACWR ${acwr} hai (Danger Zone). Overtraining ka high risk — aaj rest ya light mobility le.`);
  } else if (acwrZone === 'CAUTION') {
    readinessScore -= 1.5;
    reasons.push(`ACWR ${acwr} hai (Caution Zone). Load thoda zyada hai, aaj moderate rakh.`);
  } else if (acwrZone === 'UNDERTRAINING') {
    readinessScore += 1;
    reasons.push(`ACWR ${acwr} hai (Below Average). Body ready hai, aaj hard push kar sakta hai!`);
  } else {
    reasons.push(`ACWR ${acwr} — Optimal zone me hai. Consistent reh!`);
  }

  // ==========================================
  // 3. AIM URGENCY & TRAJECTORY
  // ==========================================
  const aimProgress = await getAllAimProgress(userId, sportId);
  const activeAims = aimProgress.filter((a) => a.status === 'ACTIVE');

  let mostUrgentAim: string | null = null;
  let daysToDeadline: number | null = null;
  let progressPercent: number | null = null;

  if (activeAims.length > 0) {
    // Find most urgent aim (least days remaining with lowest progress)
    const sorted = [...activeAims].sort((a, b) => a.daysRemaining - b.daysRemaining);
    const urgent = sorted[0];

    mostUrgentAim = urgent.title;
    daysToDeadline = urgent.daysRemaining;
    progressPercent = urgent.progressPercentage;

    if (daysToDeadline <= 7 && progressPercent < 80) {
      readinessScore += 1;
      reasons.push(`🔥 Aim "${urgent.title}" ki deadline ${daysToDeadline} din me hai aur progress ${progressPercent}% hai. Aaj intense session zaroori hai!`);
    } else if (daysToDeadline <= 14 && progressPercent < 60) {
      readinessScore += 0.5;
      reasons.push(`Aim "${urgent.title}" ke liye pace badhane ki zaroorat hai.`);
    } else if (progressPercent >= 90) {
      reasons.push(`🎉 Aim "${urgent.title}" almost achieved (${progressPercent}%)! Bas consistency rakh.`);
    }
  }

  const aimUrgency = {
    activeAims: activeAims.length,
    mostUrgentAim,
    daysToDeadline,
    progressPercent,
  };

  // ==========================================
  // 4. FINAL SCORE CLAMP & INTENSITY MAPPING
  // ==========================================
  readinessScore = Math.max(1, Math.min(10, Math.round(readinessScore * 10) / 10));

  let suggestedIntensity: ReadinessResult['suggestedIntensity'];
  let guideline: string;

  if (readinessScore <= 3) {
    suggestedIntensity = 'REST';
    guideline = `🛌 Aaj REST ka din hai. Body ko recover hone de — light stretching ya walk kar. Kal fresh hoke wapas aana!`;
  } else if (readinessScore <= 5) {
    suggestedIntensity = 'LIGHT';
    guideline = `🧘 Aaj LIGHT session rakh — easy jog, mobility work, ya technique drill. Heavy push mat kar.`;
  } else if (readinessScore <= 7) {
    suggestedIntensity = 'MODERATE';
    guideline = `💪 Aaj MODERATE intensity ka din hai. Normal training kar, par max effort mat laga.`;
  } else if (readinessScore <= 8.5) {
    suggestedIntensity = 'HARD';
    guideline = `🔥 Body ready hai! Aaj HARD session laga — tempo, intervals, ya heavy lifts. Apne aim ke liye push kar!`;
  } else {
    suggestedIntensity = 'MAX';
    guideline = `🚀 Peak readiness! Aaj MAX effort de sakta hai — PB attempt ya race-pace session ka best din hai!`;
  }

  return {
    readinessScore,
    guideline,
    suggestedIntensity,
    reasons,
    yesterdaySummary,
    loadStatus,
    aimUrgency,
  };
};