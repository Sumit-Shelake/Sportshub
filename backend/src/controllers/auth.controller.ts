// backend/src/controllers/auth.controller.ts
import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma';

const JWT_SECRET = process.env.JWT_SECRET || 'sportshub_secret_2025';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

export const register = async (req: Request, res: Response) => {
  try {
    const { email, password, fullName, sportName, position, skillLevel } = req.body;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ status: 'error', message: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // 1. Create User & AthleteProfile
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        fullName,
        athleteProfile: {
          create: {},
        },
      },
      include: {
        athleteProfile: true,
      },
    });

    // 2. Create Initial Sport
    const chosenSportName = sportName?.trim() || 'General Athletics';
    const sport = await prisma.athleteSport.create({
      data: {
        athleteProfileId: user.athleteProfile!.id,
        sportName: chosenSportName,
        position: position || null,
        skillLevel: skillLevel || 'INTERMEDIATE',
        isPrimary: true,
      },
    });

    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN as any,
    });

    return res.status(201).json({
      status: 'success',
      data: {
        token,
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          sports: [sport],
        },
        sports: [sport],
        sport,
      },
    });
  } catch (error: any) {
    console.error('Register Error:', error);
    return res.status(500).json({ status: 'error', message: error.message || 'Registration failed' });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        athleteProfile: {
          include: {
            athleteSports: true,
          },
        },
      },
    });

    if (!user) {
      return res.status(401).json({ status: 'error', message: 'Invalid email or password' });
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      return res.status(401).json({ status: 'error', message: 'Invalid email or password' });
    }

    // Auto-create AthleteProfile and default sport if missing
    let profile = user.athleteProfile;
    if (!profile) {
      profile = await prisma.athleteProfile.create({
        data: { userId: user.id },
        include: { athleteSports: true },
      });
    }

    let sports = profile.athleteSports || [];
    if (sports.length === 0) {
      const defaultSport = await prisma.athleteSport.create({
        data: {
          athleteProfileId: profile.id,
          sportName: 'General Athletics',
          skillLevel: 'INTERMEDIATE',
          isPrimary: true,
        },
      });
      sports = [defaultSport];
    }

    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN as any,
    });

    return res.status(200).json({
      status: 'success',
      data: {
        token,
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          bio: user.bio,
          avatarUrl: user.avatarUrl,
          heightCm: user.heightCm,
          weightKg: user.weightKg,
          sports,
        },
        sports,
      },
    });
  } catch (error: any) {
    console.error('Login Error:', error);
    return res.status(500).json({ status: 'error', message: error.message || 'Login failed' });
  }
};

export const getMe = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.userId || (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }

    let user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        athleteProfile: {
          include: {
            athleteSports: true,
          },
        },
      },
    });

    if (!user) {
      return res.status(404).json({ status: 'error', message: 'User not found' });
    }

    // Auto-heal missing profile or sport
    let profile = user.athleteProfile;
    if (!profile) {
      profile = await prisma.athleteProfile.create({
        data: { userId: user.id },
        include: { athleteSports: true },
      });
    }

    let sports = profile.athleteSports || [];
    if (sports.length === 0) {
      const defaultSport = await prisma.athleteSport.create({
        data: {
          athleteProfileId: profile.id,
          sportName: 'General Athletics',
          skillLevel: 'INTERMEDIATE',
          isPrimary: true,
        },
      });
      sports = [defaultSport];
    }

    return res.status(200).json({
      status: 'success',
      data: {
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          bio: user.bio,
          avatarUrl: user.avatarUrl,
          heightCm: user.heightCm,
          weightKg: user.weightKg,
          sports,
        },
        sports,
      },
    });
  } catch (error: any) {
    console.error('GetMe Error:', error);
    return res.status(500).json({ status: 'error', message: error.message || 'Failed to get user' });
  }
};