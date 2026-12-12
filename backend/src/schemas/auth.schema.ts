import { z } from 'zod';

/**
 * Schema for POST /api/auth/register request body.
 */
export const registerSchema = z.object({
  name: z.string(),
  email: z.string().email(),
  password: z.string().min(8),
});
