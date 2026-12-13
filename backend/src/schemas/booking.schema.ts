import { z } from 'zod';

/**
 * Schema for POST /api/events/:id/book request body.
 */
export const bookEventSchema = z.object({
  tickets: z.number().int().min(1),
});

export type BookEventSchemaInput = z.infer<typeof bookEventSchema>;
