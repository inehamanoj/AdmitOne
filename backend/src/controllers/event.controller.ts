import type { NextFunction, Request, Response } from 'express';
import { ValidationError } from '../errors/app.error';
import { createEventSchema } from '../schemas/event.schema';
import type { EventService } from '../services/event.service';

export interface EventController {
  create(req: Request, res: Response, next: NextFunction): Promise<void>;
  listUpcoming(req: Request, res: Response, next: NextFunction): Promise<void>;
}

/**
 * Creates HTTP handlers for event endpoints.
 */
export function createEventController(eventService: EventService): EventController {
  return {
    async create(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const parsed = createEventSchema.safeParse(req.body);
        if (!parsed.success) {
          const message = parsed.error.issues[0]?.message ?? 'Invalid request body';
          throw new ValidationError(message);
        }

        const event = await eventService.createEvent(parsed.data);
        res.status(201).json(event);
      } catch (error) {
        next(error);
      }
    },

    async listUpcoming(_req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const events = await eventService.listUpcomingEvents();
        res.status(200).json(events);
      } catch (error) {
        next(error);
      }
    },
  };
}
