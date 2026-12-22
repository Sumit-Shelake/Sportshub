import { prisma } from '../config/db';

/**
 * Recalculates Personal Best for a specific workout type.
 * Called automatically after every CREATE, UPDATE, or DELETE of a workout log.
 * Also updates the linked Aim's currentBestValue.
 */
export const recalculatePBForWorkoutType = async (
  workoutTypeId: string,
  userId: string
): Promise<{ newPB: number | null; isImproved: boolean }> => {
  // 1. Fetch workout type to know direction (higher/lower is better)
  const workoutType = await prisma.workoutType.findFirst({
    where: { id: workoutTypeId, userId },
    include: {
      linkedAim: {
        select: { id: true, direction: true },
      },
    },
  });

  if (!workoutType) {
    return { newPB: null, isImproved: false };
  }

  // 2. Find the best log based on direction
  const bestLog = await prisma.workoutLog.findFirst({
    where: { workoutTypeId },
    orderBy: {
      primaryValue: workoutType.direction === 'HIGHER_IS_BETTER' ? 'desc' : 'asc',
    },
    select: {
      id: true,
      primaryValue: true,
    },
  });

  const newPBValue = bestLog?.primaryValue ?? null;

  // 3. Reset all logs' isPersonalBest flag to false
  await prisma.workoutLog.updateMany({
    where: { workoutTypeId },
    data: { isPersonalBest: false },
  });

  // 4. Mark the new best log as PB
  if (bestLog) {
    await prisma.workoutLog.update({
      where: { id: bestLog.id },
      data: { isPersonalBest: true },
    });
  }

  // 5. Update linked Aim's currentBestValue if applicable
  let isImproved = false;
  if (workoutType.linkedAim && newPBValue !== null) {
    const aim = await prisma.aim.findUnique({
      where: { id: workoutType.linkedAim.id },
    });

    if (aim && aim.status === 'ACTIVE') {
      const isBetter =
        workoutType.direction === 'HIGHER_IS_BETTER'
          ? newPBValue > (aim.currentBestValue ?? aim.baselineValue)
          : newPBValue < (aim.currentBestValue ?? aim.baselineValue);

      if (isBetter || aim.currentBestValue === null) {
        isImproved = true;
        await prisma.aim.update({
          where: { id: aim.id },
          data: { currentBestValue: newPBValue },
        });

        // Auto-mark aim as ACHIEVED if target is met
        const targetMet =
          workoutType.direction === 'HIGHER_IS_BETTER'
            ? newPBValue >= aim.targetValue
            : newPBValue <= aim.targetValue;

        if (targetMet) {
          await prisma.aim.update({
            where: { id: aim.id },
            data: { status: 'ACHIEVED' },
          });
        }
      }
    }
  }

  return { newPB: newPBValue, isImproved };
};