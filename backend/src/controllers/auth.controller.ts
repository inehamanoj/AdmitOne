import type { NextFunction, Request, Response } from 'express';
import { ValidationError } from '../errors/app.error';
import { loginSchema, registerSchema } from '../schemas/auth.schema';
import type { AuthService } from '../services/auth.service';

export interface AuthController {
  register(req: Request, res: Response, next: NextFunction): Promise<void>;
  login(req: Request, res: Response, next: NextFunction): Promise<void>;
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

    async login(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const parsed = loginSchema.safeParse(req.body);
        if (!parsed.success) {
          const message = parsed.error.issues[0]?.message ?? 'Invalid request body';
          throw new ValidationError(message);
        }

        const result = await authService.login({
          email: parsed.data.email,
          password: parsed.data.password,
        });
        res.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },
  };
}
