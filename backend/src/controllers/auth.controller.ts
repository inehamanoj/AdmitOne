import type { NextFunction, Request, Response } from 'express';
import { ValidationError } from '../errors/app.error';
import { registerSchema } from '../schemas/auth.schema';
import type { AuthService } from '../services/auth.service';

export interface AuthController {
  register(req: Request, res: Response, next: NextFunction): Promise<void>;
}

/**
 * Creates HTTP handlers for authentication endpoints.
 */
export function createAuthController(authService: AuthService): AuthController {
  return {
    async register(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const parsed = registerSchema.safeParse(req.body);
        if (!parsed.success) {
          const message = parsed.error.issues[0]?.message ?? 'Invalid request body';
          throw new ValidationError(message);
        }

        const user = await authService.register({
          name: parsed.data.name,
          email: parsed.data.email,
          password: parsed.data.password,
        });
        res.status(201).json(user);
      } catch (error) {
        next(error);
      }
    },
  };
}
