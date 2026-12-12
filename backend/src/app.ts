import express from 'express';
import { prisma } from './config/prisma';
import { createAuthController } from './controllers/auth.controller';
import { errorHandler } from './middleware/error.middleware';
import { createUserRepository } from './repositories/user.repository';
import { createAuthRouter } from './routes/auth.routes';
import bookingRouter from './routes/booking.routes';
import healthRouter from './routes/health.routes';
import { createAuthService } from './services/auth.service';

const app = express();

app.use(express.json());
app.use('/api', healthRouter);

const userRepository = createUserRepository(prisma);
const authService = createAuthService(userRepository);
const authController = createAuthController(authService);
app.use('/api/auth', createAuthRouter(authController));
app.use('/api/bookings', bookingRouter);

app.use(errorHandler);

export default app;
