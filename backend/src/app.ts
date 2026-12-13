import express from 'express';
import { prisma } from './config/prisma';
import { createAuthController } from './controllers/auth.controller';
import { createBookingController } from './controllers/booking.controller';
import { createEventController } from './controllers/event.controller';
import { errorHandler } from './middleware/error.middleware';
import { createBookingRepository } from './repositories/booking.repository';
import { createEventRepository } from './repositories/event.repository';
import { createUserRepository } from './repositories/user.repository';
import { createAuthRouter } from './routes/auth.routes';
import { createBookingRouter, createEventBookingRouter } from './routes/booking.routes';
import { createEventRouter } from './routes/event.routes';
import healthRouter from './routes/health.routes';
import { createAuthService } from './services/auth.service';
import { createBookingService } from './services/booking.service';
import { createEventService } from './services/event.service';

const app = express();

app.use(express.json());
app.use('/api', healthRouter);

const userRepository = createUserRepository(prisma);
const authService = createAuthService(userRepository);
const authController = createAuthController(authService);
app.use('/api/auth', createAuthRouter(authController));

const eventRepository = createEventRepository(prisma);
const eventService = createEventService(eventRepository);
const eventController = createEventController(eventService);
app.use('/api/events', createEventRouter(eventController));

const bookingRepository = createBookingRepository(prisma);
const bookingService = createBookingService(bookingRepository);
const bookingController = createBookingController(bookingService);
app.use('/api/events', createEventBookingRouter(bookingController));
app.use('/api/bookings', createBookingRouter(bookingController));

app.use(errorHandler);

export default app;
