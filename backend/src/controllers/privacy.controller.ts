import { Response } from 'express';
import { prisma } from '../config/db';
import cloudinary from '../config/cloudinary';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { generateResumePDF } from '../services/resume-pdf.service';

// 1. DOWNLOAD PDF RESUME
export const downloadResumePDF = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ status: 'error', message: 'Unauthorized' });
      return;
    }

    const pdfBuffer = await generateResumePDF(String(userId));

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="SportsHub_Resume.pdf"');
    res.setHeader('Content-Length', pdfBuffer.length);
    res.status(200).send(pdfBuffer);
  } catch (error) {
    console.error('❌ PDF Generation Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to generate PDF resume' });
  }
};

// 2. EXPORT ALL DATA AS JSON
export const exportDataJSON = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ status: 'error', message: 'Unauthorized' });
      return;
    }

    const [user, sports, aims, workoutTypes, logs, achievements] = await Promise.all([
      prisma.user.findUnique({
        where: { id: String(userId) },
        select: {
          id: true, name: true, email: true, bio: true,
          dateOfBirth: true, gender: true, heightCm: true, weightKg: true, createdAt: true,
        },
      }),
      prisma.athleteSport.findMany({ where: { userId: String(userId) } }),
      prisma.aim.findMany({ where: { userId: String(userId) } }),
      prisma.workoutType.findMany({ where: { userId: String(userId) } }),
      prisma.workoutLog.findMany({
        where: { userId: String(userId) },
        orderBy: { performedAt: 'desc' },
      }),
      prisma.achievement.findMany({ where: { userId: String(userId) } }),
    ]);

    const exportData = {
      exportedAt: new Date().toISOString(),
      athlete: user,
      sports,
      aims,
      workoutTypes,
      workoutLogs: logs,
      achievements,
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="SportsHub_Data_Export.json"');
    res.status(200).json(exportData);
  } catch (error) {
    console.error('❌ JSON Export Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to export data' });
  }
};

// 3. EXPORT WORKOUT LOGS AS CSV
export const exportDataCSV = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ status: 'error', message: 'Unauthorized' });
      return;
    }

    const logs = await prisma.workoutLog.findMany({
      where: { userId: String(userId) },
      orderBy: { performedAt: 'desc' },
      include: {
        workoutType: { select: { name: true, primaryMetricName: true, primaryMetricUnit: true } },
        sport: { select: { name: true } },
      },
    });

    // Build CSV
    const headers = ['Date', 'Sport', 'Workout', 'Metric', 'Value', 'Unit', 'Duration(min)', 'RPE', 'Load', 'IsPB', 'Notes'];
    const rows = logs.map((log) => [
      log.performedAt.toISOString().split('T')[0],
      log.sport.name,
      log.workoutType.name,
      log.workoutType.primaryMetricName,
      log.primaryValue.toString(),
      log.workoutType.primaryMetricUnit,
      log.durationMinutes.toString(),
      log.rpe.toString(),
      log.trainingLoad.toString(),
      log.isPersonalBest ? 'Yes' : 'No',
      `"${(log.notes || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="SportsHub_Workout_Logs.csv"');
    res.status(200).send(csvContent);
  } catch (error) {
    console.error('❌ CSV Export Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to export CSV' });
  }
};

// 4. DELETE ACCOUNT (Full Wipe - GDPR Compliant)
export const deleteAccount = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ status: 'error', message: 'Unauthorized' });
      return;
    }

    // Delete all certificates from Cloudinary
    const achievements = await prisma.achievement.findMany({
      where: { userId: String(userId) },
      select: { certificatePublicId: true },
    });

    for (const a of achievements) {
      if (a.certificatePublicId) {
        try {
          await cloudinary.uploader.destroy(a.certificatePublicId);
        } catch {
          // Continue even if Cloudinary delete fails
        }
      }
    }

    // Delete entire Cloudinary folder for this user
    try {
      await cloudinary.api.delete_resources_by_prefix(`sportshub/certificates/${userId}`);
    } catch {
      // Continue
    }

    // Delete user from database (Cascade will delete all related records)
    await prisma.user.delete({
      where: { id: String(userId) },
    });

    res.status(200).json({
      status: 'success',
      message: 'Account and all associated data permanently deleted.',
    });
  } catch (error) {
    console.error('❌ Delete Account Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to delete account' });
  }
};