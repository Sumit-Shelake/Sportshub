import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { prisma } from './config/db';

// Route Imports
import authRoutes from './routes/auth.routes';
import sportRoutes from './routes/sport.routes';
import profileRoutes from './routes/profile.routes';
import aimRoutes from './routes/aim.routes';
import workoutTypeRoutes from './routes/workout-type.routes';
import workoutLogRoutes from './routes/workout-log.routes';
import analyticsRoutes from './routes/analytics.routes';
import achievementRoutes from './routes/achievement.routes';
import resumeRoutes from './routes/resume.routes';
import privacyRoutes from './routes/privacy.routes';
import snapshotRoutes from './routes/snapshot.routes';

// Middleware Imports
import { notFoundHandler } from './middlewares/not-found.middleware';
import { globalErrorHandler } from './middlewares/error.middleware';
import { sanitizeBody } from './middlewares/sanitize.middleware';

// Cron Scheduler
import { startCronJobs } from './services/cron/scheduler';

const app: Application = express();

// Middlewares
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(sanitizeBody);
app.use(morgan('dev'));

// System Health Check
app.get('/api/health', async (_req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({
      status: 'success',
      service: 'SportsHub API (Node.js + Express + TypeScript)',
      database: 'connected (Neon PostgreSQL)',
      environment: env.NODE_ENV,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('❌ Database Connection Error:', error);
    res.status(500).json({
      status: 'error',
      database: 'disconnected',
      message: 'Failed to connect to Neon PostgreSQL',
    });
  }
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/sports', sportRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/aims', aimRoutes);
app.use('/api/workout-types', workoutTypeRoutes);
app.use('/api/workout-logs', workoutLogRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/achievements', achievementRoutes);
app.use('/api/resume', resumeRoutes);
app.use('/api/privacy', privacyRoutes);
app.use('/api/snapshots', snapshotRoutes);

// 404 Catch-All Handler
app.use(notFoundHandler);

// Centralized Global Error Handler
app.use(globalErrorHandler);

const warmUpDatabase = async (): Promise<void> => {
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      console.log('✅ Database connected');
      return;
    } catch {
      console.log(`⏳ Waiting for database to wake up (attempt ${attempt}/5)...`);
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
  }
  console.error('❌ Could not reach database. Check DATABASE_URL / internet / Neon dashboard.');
};

const PORT = Number(env.PORT) || 5000;

if (env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`🚀 SportsHub Backend running on http://localhost:${PORT}/api/health`);

    // Start Cron Jobs after server is running
    startCronJobs();

    // Neon free tier suspends the DB after ~5 min idle (first request then fails).
    // Wake it up on start (with retries) and ping every 4 min while the server runs.
    warmUpDatabase();
    setInterval(() => {
      prisma.$queryRaw`SELECT 1`.catch(() => undefined);
    }, 4 * 60 * 1000);
  });
}

export default app;