import type { NextFunction, Request, Response } from 'express';
import { UnauthorizedError, ValidationError } from '../errors/app.error';
import { bookEventSchema } from '../schemas/booking.schema';
import type { BookingService } from '../services/booking.service';

export interface BookingController {
  book(req: Request, res: Response, next: NextFunction): Promise<void>;
  cancel(req: Request, res: Response, next: NextFunction): Promise<void>;
  listMine(req: Request, res: Response, next: NextFunction): Promise<void>;
}

function getAuthenticatedUserId(req: Request): string {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }
  return req.user.id;
}

function getRequiredParam(req: Request, name: string): string {
  const value = req.params[name];
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ValidationError(`Invalid ${name} parameter`);
  }
  return value;
}

/**
 * Creates HTTP handlers for booking endpoints.
 */
export function createBookingController(bookingService: BookingService): BookingController {
  return {
    async book(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const userId = getAuthenticatedUserId(req);
        const eventId = getRequiredParam(req, 'id');
        const parsed = bookEventSchema.safeParse(req.body);
        if (!parsed.success) {
          const message = parsed.error.issues[0]?.message ?? 'Invalid request body';
          throw new ValidationError(message);
        }

        const booking = await bookingService.bookEvent(userId, eventId, parsed.data.tickets);
        res.status(201).json(booking);
      } catch (error) {
        next(error);
      }
    },

    async cancel(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const userId = getAuthenticatedUserId(req);
        const bookingId = getRequiredParam(req, 'id');
        const booking = await bookingService.cancelBooking(userId, bookingId);
        res.status(200).json(booking);
      } catch (error) {
        next(error);
      }
    },

    async listMine(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const userId = getAuthenticatedUserId(req);
        const bookings = await bookingService.listMyBookings(userId);
        res.status(200).json(bookings);
      } catch (error) {
        next(error);
      }
    },
  };
}
