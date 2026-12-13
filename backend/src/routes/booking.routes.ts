import { Router } from 'express';
import type { BookingController } from '../controllers/booking.controller';
import { requireAuth } from '../middleware/auth.middleware';

/**
 * Creates the Express router for /api/bookings routes.
 */
export function createBookingRouter(bookingController: BookingController): Router {
  const router = Router();

  router.get('/me', requireAuth, (req, res, next) => bookingController.listMine(req, res, next));
  router.post('/:id/cancel', requireAuth, (req, res, next) =>
    bookingController.cancel(req, res, next),
  );

  return router;
}

/**
 * Creates the Express router for event-scoped booking routes under /api/events.
 */
export function createEventBookingRouter(bookingController: BookingController): Router {
  const router = Router();

  router.post('/:id/book', requireAuth, (req, res, next) => bookingController.book(req, res, next));

  return router;
}
