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

/**
 * Schema for POST /api/events/:id/add-seats request body.
 */
export const addSeatsSchema = z.object({
  seats: z.number().int().min(1),
});

const nonNegativeIntQuerySchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() !== '' ? Number(value) : value),
  z.number().int().min(0),
);

/**
 * Schema for GET /api/events/search query parameters.
 */
export const searchEventsQuerySchema = z.object({
  name: z.string().trim().min(1).optional(),
  venue: z.string().trim().min(1).optional(),
  category: eventCategoryInputSchema.optional(),
  from: z.iso
    .datetime({ offset: true })
    .transform((value) => new Date(value))
    .optional(),
  to: z.iso
    .datetime({ offset: true })
    .transform((value) => new Date(value))
    .optional(),
  minPrice: nonNegativeIntQuerySchema.optional(),
  maxPrice: nonNegativeIntQuerySchema.optional(),
});

export type CreateEventSchemaInput = z.infer<typeof createEventSchema>;
export type UpdateEventSchemaInput = z.infer<typeof updateEventSchema>;
export type AddSeatsSchemaInput = z.infer<typeof addSeatsSchema>;
export type SearchEventsQuerySchemaInput = z.infer<typeof searchEventsQuerySchema>;
