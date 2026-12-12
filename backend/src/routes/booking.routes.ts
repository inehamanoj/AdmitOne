import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';

const bookingRouter = Router();

bookingRouter.get('/me', requireAuth, (_req, res) => {
  res.status(200).json([]);
});

export default bookingRouter;
