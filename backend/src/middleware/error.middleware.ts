import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/app.error';

/**
 * Central Express error handler mapping AppError instances to JSON error responses.
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  // Express requires 4 parameters to recognize error-handling middleware.
  _next: NextFunction,
): void {
  void _next;

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
      },
    });
    return;
  }

  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred',
    },
  });
}
