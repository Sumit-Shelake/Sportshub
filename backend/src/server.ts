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

// Middleware Imports
import { notFoundHandler } from './middlewares/not-found.middleware';
import { globalErrorHandler } from './middlewares/error.middleware';

const app: Application = express();

// Middlewares
app.use(helmet());
app.use(cors());
app.use(express.json());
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

// 404 Catch-All Handler
app.use(notFoundHandler);

// Centralized Global Error Handler
app.use(globalErrorHandler);

const PORT = Number(env.PORT) || 5000;

if (env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`🚀 SportsHub Backend running on http://localhost:${PORT}/api/health`);
  });
}

export default app;