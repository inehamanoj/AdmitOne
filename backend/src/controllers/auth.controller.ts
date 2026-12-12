import type { NextFunction, Request, Response } from 'express';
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
        const body = req.body as { name: string; email: string; password: string };
        const user = await authService.register({
          name: body.name,
          email: body.email,
          password: body.password,
        });
        res.status(201).json(user);
      } catch (error) {
        next(error);
      }
    },
  };
}
