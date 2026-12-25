import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../config/db';
import { signToken } from '../utils/jwt';
import { registerSchema, loginSchema } from '../schemas/auth.schema';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';

// 1. REGISTER ATHLETE
export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = registerSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { name, email, password, initialSportName, initialSportCategory } = parsed.data;

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      res.status(409).json({
        status: 'error',
        message: 'An athlete account with this email already exists.',
      });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    // Create user (and optional first sport) in an atomic transaction
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        isPrivate: true,
        ...(initialSportName
          ? {
              sports: {
                create: {
                  name: initialSportName.trim(),
                  category: initialSportCategory?.trim() || 'General',
                  isActive: true,
                },
              },
            }
          : {}),
      },
      include: {
        sports: true,
      },
    });

    const token = signToken({ userId: user.id, email: user.email });

    res.status(201).json({
      status: 'success',
      message: 'Athlete registered successfully',
      data: {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          isPrivate: user.isPrivate,
          sports: user.sports,
        },
      },
    });
  } catch (error) {
    console.error('❌ Register Error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error during registration',
    });
  }
};

// 2. LOGIN ATHLETE
export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { email, password } = parsed.data;

    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        sports: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!user) {
      res.status(401).json({
        status: 'error',
        message: 'Invalid email or password',
      });
      return;
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

    if (!isPasswordValid) {
      res.status(401).json({
        status: 'error',
        message: 'Invalid email or password',
      });
      return;
    }

    const token = signToken({ userId: user.id, email: user.email });

    res.status(200).json({
      status: 'success',
      message: 'Logged in successfully',
      data: {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          bio: user.bio,
          isPrivate: user.isPrivate,
          sports: user.sports,
        },
      },
    });
  } catch (error) {
    console.error('❌ Login Error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error during login',
    });
  }
};

// 3. GET CURRENT LOGGED-IN ATHLETE (/api/auth/me)
export const getMe = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        bio: true,
        dateOfBirth: true,
        gender: true,
        heightCm: true,
        weightKg: true,
        avatarUrl: true,
        isPrivate: true,
        createdAt: true,
        sports: {
          orderBy: { createdAt: 'asc' },
        },
        aims: {
          where: { status: 'ACTIVE' },
        },
      },
    });

    if (!user) {
      res.status(404).json({
        status: 'error',
        message: 'Athlete account not found',
      });
      return;
    }

    // Older accounts (registered before the sport-name bug was fixed) have no sport.
    // Create a default one so the app is usable.
    let sports = user.sports;
    if (sports.length === 0) {
      const created = await prisma.athleteSport.create({
        data: { userId: user.id, name: 'General Athletics', category: 'General', isActive: true },
      });
      sports = [created];
    }

    const activeSport = sports.find((s: { isActive: boolean }) => s.isActive) || sports[0] || null;

    res.status(200).json({
      status: 'success',
      data: {
        user: { ...user, sports },
        activeSport,
      },
    });
  } catch (error) {
    console.error('❌ GetMe Error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch athlete profile',
    });
  }
};