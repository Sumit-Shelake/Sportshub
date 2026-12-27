
import { prisma } from '../config/db';
import { getLoadAnalytics } from './sports-science.service';
import { getAllAimProgress } from './aim-progress.service';

export interface ReadinessResult {
  readinessScore: number;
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
  let readinessScore = 7;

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
  const totalLoad = yesterdayLogs.reduce((sum, log) => sum + log.trainingLoad, 0);
  const maxRPE = hadSession
    ? Math.max(...yesterdayLogs.map((log) => log.rpe))
    : 0;
  const wasPB = yesterdayLogs.some((log) => log.isPersonalBest);
  const sessionCount = yesterdayLogs.length;

  const yesterdaySummary = {
    hadSession,
    totalLoad,
    maxRPE,
    wasPB,
    sessionCount,
  };

  if (hadSession) {
    if (maxRPE >= 9) {
      readinessScore -= 3;
      reasons.push('Yesterday was very intense (RPE 9+). Prioritise recovery today.');
    } else if (maxRPE >= 7) {
      readinessScore -= 1.5;
      reasons.push('Yesterday was a moderate-hard session. Keep today easier.');
    }

    if (wasPB) {
      readinessScore -= 1;
      reasons.push('You achieved a personal best yesterday. Allow additional recovery.');
    }

    if (sessionCount >= 2) {
      readinessScore -= 1;
      reasons.push('You completed multiple sessions yesterday. Recovery is important.');
    }
  } else {
    reasons.push('No workout was logged yesterday. Consider how you feel before training.');
  }

  const loadAnalytics = await getLoadAnalytics(userId, sportId);
  const { acwr, acwrZone } = loadAnalytics;

  const loadStatus = {
    acwr,
    zone: acwrZone,
  };

  if (acwrZone === 'DANGER') {
    readinessScore -= 3;
    reasons.push(`ACWR ${acwr} is in the danger zone. Consider rest or light recovery.`);
  } else if (acwrZone === 'CAUTION') {
    readinessScore -= 1.5;
    reasons.push(`ACWR ${acwr} is in the caution zone. Avoid a sudden increase in load.`);
  } else if (acwrZone === 'UNDERTRAINING') {
    reasons.push(`ACWR ${acwr} is below the usual range. Increase training gradually, not abruptly.`);
  } else {
    reasons.push(`ACWR ${acwr} is in the optimal zone.`);
  }

  const aimProgress = await getAllAimProgress(userId, sportId);
  const activeAims = aimProgress.filter((aim) => aim.status === 'ACTIVE');

  let mostUrgentAim: string | null = null;
  let daysToDeadline: number | null = null;
  let progressPercent: number | null = null;

  if (activeAims.length > 0) {
    const sorted = [...activeAims].sort(
      (a, b) => a.daysRemaining - b.daysRemaining
    );

    const urgent = sorted[0];
    mostUrgentAim = urgent.title;
    daysToDeadline = urgent.daysRemaining;
    progressPercent = urgent.progressPercentage;

    if (daysToDeadline <= 7 && progressPercent < 80) {
      reasons.push(
        `Your aim "${urgent.title}" has a deadline approaching. Review your plan, but do not increase intensity solely because of the deadline.`
      );
    } else if (progressPercent >= 90) {
      reasons.push(`Your aim "${urgent.title}" is nearly achieved. Maintain consistent training.`);
    }
  }

  const aimUrgency = {
    activeAims: activeAims.length,
    mostUrgentAim,
    daysToDeadline,
    progressPercent,
  };

  readinessScore = Math.max(
    1,
    Math.min(10, Math.round(readinessScore * 10) / 10)
  );

  let suggestedIntensity: ReadinessResult['suggestedIntensity'];
  let guideline: string;

  if (readinessScore <= 3) {
    suggestedIntensity = 'REST';
    guideline = 'Rest or gentle recovery may be appropriate today. Pay attention to pain, illness and unusual fatigue.';
  } else if (readinessScore <= 5) {
    suggestedIntensity = 'LIGHT';
    guideline = 'Keep training light. Consider mobility, easy technique work or a comfortable session.';
  } else if (readinessScore <= 7) {
    suggestedIntensity = 'MODERATE';
    guideline = 'A moderate session may be appropriate if you feel well. Avoid maximal efforts.';
  } else if (readinessScore <= 8.5) {
    suggestedIntensity = 'HARD';
    guideline = 'A harder session may be considered if you feel recovered and have no warning symptoms. Avoid sudden load increases.';
  } else {
    suggestedIntensity = 'MAX';
    guideline = 'The training-load indicators look favourable, but they cannot confirm full recovery. Use your own symptoms and coaching judgement before maximal efforts.';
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
