import { Response } from 'express';
import { UploadApiResponse } from 'cloudinary';
import { prisma } from '../config/db';
import cloudinary from '../config/cloudinary';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { createAchievementSchema, updateAchievementSchema } from '../schemas/achievement.schema';

// Helper: Upload buffer to Cloudinary
const uploadToCloudinary = (buffer: Buffer, folder: string): Promise<UploadApiResponse> => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'auto' },
      (error, result) => {
        if (error) reject(error);
        else resolve(result as UploadApiResponse);
      }
    );
    uploadStream.end(buffer);
  });
};

// 1. CREATE ACHIEVEMENT (With Optional Certificate Upload)
export const createAchievement = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ status: 'error', message: 'Unauthorized' });
      return;
    }

    const parsed = createAchievementSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { sportId, title, competitionName, level, eventDate, positionOrMedal, officialRecordValue, notes } = parsed.data;

    // Verify sport
    const sport = await prisma.athleteSport.findFirst({
      where: { id: String(sportId), userId: String(userId) },
    });

    if (!sport) {
      res.status(404).json({ status: 'error', message: 'Sport not found' });
      return;
    }

    // Upload certificate if file attached
    let certificateUrl: string | null = null;
    let certificatePublicId: string | null = null;

    if (req.file) {
      const uploadResult = await uploadToCloudinary(req.file.buffer, `sportshub/certificates/${userId}`);
      certificateUrl = uploadResult.secure_url;
      certificatePublicId = uploadResult.public_id;
    }

    const achievement = await prisma.achievement.create({
      data: {
        userId: String(userId),
        sportId: String(sportId),
        title: title.trim(),
        competitionName: competitionName.trim(),
        level,
        eventDate: new Date(eventDate),
        positionOrMedal: positionOrMedal?.trim() || null,
        officialRecordValue: officialRecordValue?.trim() || null,
        certificateUrl,
        certificatePublicId,
        notes: notes?.trim() || null,
      },
    });

    res.status(201).json({
      status: 'success',
      message: 'Achievement added successfully',
      data: { achievement },
    });
  } catch (error) {
    console.error('❌ CreateAchievement Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to create achievement' });
  }
};

// 2. GET ALL ACHIEVEMENTS
export const getAchievements = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { sportId } = req.query;

    if (!userId) {
      res.status(401).json({ status: 'error', message: 'Unauthorized' });
      return;
    }

    const achievements = await prisma.achievement.findMany({
      where: {
        userId: String(userId),
        ...(sportId ? { sportId: String(sportId) } : {}),
      },
      orderBy: { eventDate: 'desc' },
      include: {
        sport: { select: { id: true, name: true } },
      },
    });

    res.status(200).json({
      status: 'success',
      data: { achievements },
    });
  } catch (error) {
    console.error('❌ GetAchievements Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to fetch achievements' });
  }
};

// 3. UPDATE ACHIEVEMENT
export const updateAchievement = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const achievementId = req.params.id as string;

    if (!userId || !achievementId) {
      res.status(400).json({ status: 'error', message: 'Achievement ID is required' });
      return;
    }

    const parsed = updateAchievementSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const existing = await prisma.achievement.findFirst({
      where: { id: String(achievementId), userId: String(userId) },
    });

    if (!existing) {
      res.status(404).json({ status: 'error', message: 'Achievement not found' });
      return;
    }

    const { eventDate, ...rest } = parsed.data;

    // Handle new certificate upload
    let certificateData = {};
    if (req.file) {
      // Delete old certificate from Cloudinary if exists
      if (existing.certificatePublicId) {
        await cloudinary.uploader.destroy(existing.certificatePublicId);
      }
      const uploadResult = await uploadToCloudinary(req.file.buffer, `sportshub/certificates/${userId}`);
      certificateData = {
        certificateUrl: uploadResult.secure_url,
        certificatePublicId: uploadResult.public_id,
      };
    }

    const updated = await prisma.achievement.update({
      where: { id: String(achievementId) },
      data: {
        ...rest,
        ...(eventDate ? { eventDate: new Date(eventDate) } : {}),
        ...certificateData,
      },
    });

    res.status(200).json({
      status: 'success',
      message: 'Achievement updated successfully',
      data: { achievement: updated },
    });
  } catch (error) {
    console.error('❌ UpdateAchievement Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to update achievement' });
  }
};

// 4. DELETE ACHIEVEMENT
export const deleteAchievement = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const achievementId = req.params.id as string;

    if (!userId || !achievementId) {
      res.status(400).json({ status: 'error', message: 'Achievement ID is required' });
      return;
    }

    const existing = await prisma.achievement.findFirst({
      where: { id: String(achievementId), userId: String(userId) },
    });

    if (!existing) {
      res.status(404).json({ status: 'error', message: 'Achievement not found' });
      return;
    }

    // Delete certificate from Cloudinary
    if (existing.certificatePublicId) {
      await cloudinary.uploader.destroy(existing.certificatePublicId);
    }

    await prisma.achievement.delete({
      where: { id: String(achievementId) },
    });

    res.status(200).json({
      status: 'success',
      message: 'Achievement deleted successfully',
    });
  } catch (error) {
    console.error('❌ DeleteAchievement Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to delete achievement' });
  }
};