import type { NextFunction, Request, Response } from 'express';
import type { z } from 'zod';
import { ValidationError } from '../errors/app.error';
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from '../schemas/event.schema';
import type { EventService } from '../services/event.service';

export interface EventController {
  create(req: Request, res: Response, next: NextFunction): Promise<void>;
  listUpcoming(req: Request, res: Response, next: NextFunction): Promise<void>;
  search(req: Request, res: Response, next: NextFunction): Promise<void>;
  update(req: Request, res: Response, next: NextFunction): Promise<void>;
  remove(req: Request, res: Response, next: NextFunction): Promise<void>;
  addSeats(req: Request, res: Response, next: NextFunction): Promise<void>;
}

function parseWithSchema<T>(
  schema: z.ZodType<T>,
  input: unknown,
  fallbackMessage = 'Invalid request body',
): T {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? fallbackMessage;
    throw new ValidationError(message);
  }
  return parsed.data;
}

function getRequiredParam(req: Request, name: string): string {
  const value = req.params[name];
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ValidationError(`Invalid ${name} parameter`);
  }
  return value;
}

/**
 * Creates HTTP handlers for event endpoints.
 */
export function createEventController(eventService: EventService): EventController {
  return {
    async create(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const data = parseWithSchema(createEventSchema, req.body);
        const event = await eventService.createEvent(data);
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

    async search(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const filters = parseWithSchema(
          searchEventsQuerySchema,
          req.query,
          'Invalid search query parameters',
        );
        const events = await eventService.searchEvents(filters);
        res.status(200).json(events);
      } catch (error) {
        next(error);
      }
    },

    async update(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const id = getRequiredParam(req, 'id');
        const data = parseWithSchema(updateEventSchema, req.body);
        const event = await eventService.updateEvent(id, data);
        res.status(200).json(event);
      } catch (error) {
        next(error);
      }
    },

    async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const id = getRequiredParam(req, 'id');
        await eventService.deleteEvent(id);
        res.status(204).send();
      } catch (error) {
        next(error);
      }
    },

    async addSeats(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const id = getRequiredParam(req, 'id');
        const { seats } = parseWithSchema(addSeatsSchema, req.body);
        const event = await eventService.addSeats(id, seats);
        res.status(200).json(event);
      } catch (error) {
        next(error);
      }
    },
  };
}
