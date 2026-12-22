import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { AppError } from '../utils/app-error';
import { env } from '../config/env';

export const globalErrorHandler = (
  err: Error | AppError | Prisma.PrismaClientKnownRequestError,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void => {
  let statusCode = 500;
  let message = 'Internal server error occurred';
  let errors: Record<string, string[] | undefined> | undefined = undefined;

  // 1. Handle Known App Operational Errors
  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  }
  // 2. Handle Prisma Unique Constraint Violation (e.g., duplicate email or sport)
  else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      statusCode = 409;
      const target = (err.meta?.target as string[])?.join(', ') || 'field';
      message = `Duplicate value violation: A record with this ${target} already exists.`;
    } else if (err.code === 'P2025') {
      statusCode = 404;
      message = 'The requested database record was not found.';
    } else {
      statusCode = 400;
      message = `Database operation error (${err.code}).`;
    }
  }
  // 3. Handle JSON Parsing Syntax Errors
  else if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
    statusCode = 400;
    message = 'Malformed JSON syntax in request body.';
  }
  // 4. Handle JWT Token Errors
  else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token. Please log in again.';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token expired. Please log in again.';
  }

  if (env.NODE_ENV === 'development' && statusCode === 500) {
    console.error('💥 UNHANDLED ERROR:', err);
  }

  res.status(statusCode).json({
    status: statusCode >= 500 ? 'error' : 'fail',
    message,
    ...(errors ? { errors } : {}),
    ...(env.NODE_ENV === 'development' && statusCode === 500 ? { stack: err.stack } : {}),
  });
};