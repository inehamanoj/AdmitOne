import { Router } from 'express';
import type { EventController } from '../controllers/event.controller';
import { Role } from '../generated/prisma/client';
import { requireAuth } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/role.middleware';

/**
 * Creates the Express router for event routes.
 */
export function createEventRouter(eventController: EventController): Router {
  const router = Router();

  router.post('/', requireAuth, requireRole(Role.ADMIN), (req, res, next) =>
    eventController.create(req, res, next),
  );
  router.get('/', requireAuth, (req, res, next) => eventController.listUpcoming(req, res, next));
  router.get('/search', requireAuth, (req, res, next) => eventController.search(req, res, next));
  router.put('/:id', requireAuth, requireRole(Role.ADMIN), (req, res, next) =>
    eventController.update(req, res, next),
  );
  router.delete('/:id', requireAuth, requireRole(Role.ADMIN), (req, res, next) =>
    eventController.remove(req, res, next),
  );
  router.post('/:id/add-seats', requireAuth, requireRole(Role.ADMIN), (req, res, next) =>
    eventController.addSeats(req, res, next),
  );

  return router;
}
