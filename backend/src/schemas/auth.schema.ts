import { z } from 'zod';

/**
 * Schema for POST /api/auth/register request body.
 */
export const registerSchema = z.object({
  name: z.string(),
  email: z.string().email(),
  password: z.string().min(8),
});

/**
 * Schema for POST /api/auth/login request body.
 */
export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});
