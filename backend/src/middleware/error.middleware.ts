import type { NextFunction, Request, Response } from 'express';
import { AppError, ValidationError } from '../errors/app.error';

function isMalformedJsonError(err: unknown): boolean {
  return err instanceof SyntaxError && 'type' in err && err.type === 'entity.parse.failed';
}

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

  const resolvedError = isMalformedJsonError(err)
    ? new ValidationError('Malformed JSON request body')
    : err;

  if (resolvedError instanceof AppError) {
    res.status(resolvedError.statusCode).json({
      error: {
        code: resolvedError.code,
        message: resolvedError.message,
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
