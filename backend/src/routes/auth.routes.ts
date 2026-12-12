import { Router } from 'express';
import type { AuthController } from '../controllers/auth.controller';

/**
 * Creates the Express router for authentication routes.
 */
export function createAuthRouter(authController: AuthController): Router {
  const router = Router();

  router.post('/register', (req, res, next) => authController.register(req, res, next));
  router.post('/login', (req, res, next) => authController.login(req, res, next));

  return router;
}
