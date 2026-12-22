import { Request, Response } from 'express';

export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).json({
    status: 'fail',
    message: `Cannot find endpoint [${req.method}] ${req.originalUrl} on this server.`,
  });
};