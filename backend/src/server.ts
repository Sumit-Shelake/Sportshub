import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';

const app: Application = express();

// Middlewares
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Health Check Endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'success',
    service: 'SportsHub API (Node.js + Express + TypeScript)',
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

const PORT = Number(env.PORT) || 5000;

if (env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(` SportsHub Backend running on http://localhost:${PORT}/api/health`);
  });
}

export default app;