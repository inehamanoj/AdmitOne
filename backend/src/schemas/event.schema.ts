import { z } from 'zod';

export const eventCategoryInputSchema = z.enum(['concert', 'conference', 'sports', 'theatre']);

export type EventCategoryInput = z.infer<typeof eventCategoryInputSchema>;

/**
 * Schema for POST /api/events request body.
 */
export const createEventSchema = z.object({
  name: z.string().trim().min(1),
  code: z.string().trim().min(1),
  venue: z.string().trim().min(1),
  category: eventCategoryInputSchema,
  dateTime: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
  price: z.number().int().min(0),
  seatsAvailable: z.number().int().min(0),
});

/**
 * Schema for PUT /api/events/:id request body.
 */
export const updateEventSchema = createEventSchema.partial();

export type CreateEventSchemaInput = z.infer<typeof createEventSchema>;
export type UpdateEventSchemaInput = z.infer<typeof updateEventSchema>;
