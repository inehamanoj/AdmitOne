import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../src/app';
import type { BookingStatus, EventCategory } from '../../src/generated/prisma/client';
import { resetDatabase, testPrisma } from '../helpers/testDb';

const DEFAULT_PASSWORD = 'StrongPassword123!';
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function futureDate(daysFromNow = 7): Date {
  return new Date(Date.now() + daysFromNow * MS_PER_DAY);
}

function pastDate(daysAgo = 1): Date {
  return new Date(Date.now() - daysAgo * MS_PER_DAY);
}

interface EventSeedOptions {
  code?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  dateTime?: Date;
  price?: number;
  seatsAvailable?: number;
}

interface BookingSeedOptions {
  tickets?: number;
  totalPrice?: number;
  status?: BookingStatus;
}

interface AuthenticatedUser {
  id: string;
  token: string;
}

async function seedEvent(overrides: EventSeedOptions = {}) {
  return testPrisma.event.create({
    data: {
      code: overrides.code ?? 'EVT-BOOK-001',
      name: overrides.name ?? 'Summer Rock Concert',
      venue: overrides.venue ?? 'Grand Arena',
      category: overrides.category ?? 'CONCERT',
      dateTime: overrides.dateTime ?? futureDate(7),
      price: overrides.price ?? 1500,
      seatsAvailable: overrides.seatsAvailable ?? 10,
    },
  });
}

async function seedBooking(userId: string, eventId: string, overrides: BookingSeedOptions = {}) {
  const tickets = overrides.tickets ?? 2;
  return testPrisma.booking.create({
    data: {
      userId,
      eventId,
      tickets,
      totalPrice: overrides.totalPrice ?? tickets * 1500,
      status: overrides.status ?? 'CONFIRMED',
    },
  });
}

async function registerUserAndLogin(
  email = 'user@example.com',
  name = 'Regular User',
): Promise<AuthenticatedUser> {
  const registerResponse = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: DEFAULT_PASSWORD,
  });
  expect(registerResponse.status).toBe(201);
  expect(typeof registerResponse.body.id).toBe('string');

  const loginResponse = await request(app).post('/api/auth/login').send({
    email,
    password: DEFAULT_PASSWORD,
  });
  expect(loginResponse.status).toBe(200);
  expect(typeof loginResponse.body.token).toBe('string');

  return {
    id: registerResponse.body.id as string,
    token: loginResponse.body.token as string,
  };
}

describe('Bookings integration tests', () => {
  beforeEach(resetDatabase);

  afterAll(async () => {
    await testPrisma.$disconnect();
  });

  it('POST /api/events/:id/book returns 201, decreases seatsAvailable by tickets, and stores totalPrice as price × tickets', async () => {
    const user = await registerUserAndLogin();
    const event = await seedEvent({ price: 1500, seatsAvailable: 10 });

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ tickets: 3 });

    expect(response.status).toBe(201);
    expect(response.body).toHaveProperty('id');
    expect(response.body).toMatchObject({
      userId: user.id,
      eventId: event.id,
      tickets: 3,
      totalPrice: 4500,
      status: 'CONFIRMED',
    });

    const updatedEvent = await testPrisma.event.findUnique({ where: { id: event.id } });
    expect(updatedEvent?.seatsAvailable).toBe(7);

    const savedBooking = await testPrisma.booking.findUnique({
      where: { id: response.body.id as string },
    });
    expect(savedBooking).not.toBeNull();
    expect(savedBooking?.totalPrice).toBe(4500);
    expect(savedBooking?.status).toBe('CONFIRMED');
  });

  it('POST /api/events/:id/book with tickets 0, -1, 1.5, or a string returns 400 VALIDATION_ERROR and seatsAvailable is unchanged', async () => {
    const user = await registerUserAndLogin();
    const event = await seedEvent({ seatsAvailable: 10 });

    for (const invalidTickets of [0, -1, 1.5, '2']) {
      const response = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ tickets: invalidTickets });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        error: {
          code: 'VALIDATION_ERROR',
          message: expect.any(String),
        },
      });
    }

    const unchangedEvent = await testPrisma.event.findUnique({ where: { id: event.id } });
    expect(unchangedEvent?.seatsAvailable).toBe(10);
    expect(await testPrisma.booking.count()).toBe(0);
  });

  it('POST /api/events/:id/book with tickets greater than seatsAvailable returns 409 CONFLICT and seatsAvailable is unchanged', async () => {
    const user = await registerUserAndLogin();
    const event = await seedEvent({ seatsAvailable: 3 });

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ tickets: 4 });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: {
        code: 'CONFLICT',
        message: expect.any(String),
      },
    });

    const unchangedEvent = await testPrisma.event.findUnique({ where: { id: event.id } });
    expect(unchangedEvent?.seatsAvailable).toBe(3);
    expect(await testPrisma.booking.count()).toBe(0);
  });

  it('POST /api/events/:id/book for a past event returns 409 CONFLICT and creates no booking', async () => {
    const user = await registerUserAndLogin();
    const pastEvent = await seedEvent({ dateTime: pastDate(1), seatsAvailable: 10 });

    const response = await request(app)
      .post(`/api/events/${pastEvent.id}/book`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ tickets: 1 });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: {
        code: 'CONFLICT',
        message: expect.any(String),
      },
    });

    expect(await testPrisma.booking.count()).toBe(0);
    const unchangedEvent = await testPrisma.event.findUnique({ where: { id: pastEvent.id } });
    expect(unchangedEvent?.seatsAvailable).toBe(10);
  });

  it('POST /api/events/:id/book without a token returns 401 UNAUTHORIZED', async () => {
    const event = await seedEvent({ seatsAvailable: 10 });

    const response = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      error: {
        code: 'UNAUTHORIZED',
        message: expect.any(String),
      },
    });

    expect(await testPrisma.booking.count()).toBe(0);
  });

  it('CONCURRENCY: two users booking the last seat at the same time: exactly one returns 201, the other 409, and seatsAvailable ends at 0 with one CONFIRMED booking', async () => {
    const user1 = await registerUserAndLogin('user1@example.com', 'User One');
    const user2 = await registerUserAndLogin('user2@example.com', 'User Two');
    const event = await seedEvent({ price: 2000, seatsAvailable: 1 });

    const [res1, res2] = await Promise.all([
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user1.token}`)
        .send({ tickets: 1 }),
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user2.token}`)
        .send({ tickets: 1 }),
    ]);

    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const conflictResponse = res1.status === 409 ? res1 : res2;
    expect(conflictResponse.body).toEqual({
      error: {
        code: 'CONFLICT',
        message: expect.any(String),
      },
    });

    const updatedEvent = await testPrisma.event.findUnique({ where: { id: event.id } });
    expect(updatedEvent?.seatsAvailable).toBe(0);

    const confirmedBookings = await testPrisma.booking.count({
      where: { eventId: event.id, status: 'CONFIRMED' },
    });
    expect(confirmedBookings).toBe(1);
  });

  it('POST /api/bookings/:id/cancel by the booking owner returns 200, status becomes CANCELLED, and seats are restored', async () => {
    const owner = await registerUserAndLogin('owner@example.com', 'Booking Owner');
    const event = await seedEvent({ price: 1500, seatsAvailable: 7 });
    const booking = await seedBooking(owner.id, event.id, {
      tickets: 3,
      totalPrice: 4500,
      status: 'CONFIRMED',
    });

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${owner.token}`);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: booking.id,
      status: 'CANCELLED',
    });

    const updatedBooking = await testPrisma.booking.findUnique({ where: { id: booking.id } });
    expect(updatedBooking?.status).toBe('CANCELLED');

    const updatedEvent = await testPrisma.event.findUnique({ where: { id: event.id } });
    expect(updatedEvent?.seatsAvailable).toBe(10);
  });

  it('POST /api/bookings/:id/cancel by another user returns 403 FORBIDDEN', async () => {
    const owner = await registerUserAndLogin('owner@example.com', 'Booking Owner');
    const otherUser = await registerUserAndLogin('other@example.com', 'Other User');
    const event = await seedEvent({ price: 1500, seatsAvailable: 8 });
    const booking = await seedBooking(owner.id, event.id, {
      tickets: 2,
      totalPrice: 3000,
      status: 'CONFIRMED',
    });

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${otherUser.token}`);

    expect(response.status).toBe(403);
    expect(response.body).toEqual({
      error: {
        code: 'FORBIDDEN',
        message: expect.any(String),
      },
    });

    const unchangedBooking = await testPrisma.booking.findUnique({ where: { id: booking.id } });
    expect(unchangedBooking?.status).toBe('CONFIRMED');

    const unchangedEvent = await testPrisma.event.findUnique({ where: { id: event.id } });
    expect(unchangedEvent?.seatsAvailable).toBe(8);
  });

  it('POST /api/bookings/:id/cancel twice returns 409 CONFLICT and seats are restored only once', async () => {
    const owner = await registerUserAndLogin('owner@example.com', 'Booking Owner');
    const event = await seedEvent({ price: 1500, seatsAvailable: 8 });
    const booking = await seedBooking(owner.id, event.id, {
      tickets: 2,
      totalPrice: 3000,
      status: 'CONFIRMED',
    });

    const firstResponse = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(firstResponse.status).toBe(200);

    const secondResponse = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(secondResponse.status).toBe(409);
    expect(secondResponse.body).toEqual({
      error: {
        code: 'CONFLICT',
        message: expect.any(String),
      },
    });

    const updatedBooking = await testPrisma.booking.findUnique({ where: { id: booking.id } });
    expect(updatedBooking?.status).toBe('CANCELLED');

    const updatedEvent = await testPrisma.event.findUnique({ where: { id: event.id } });
    expect(updatedEvent?.seatsAvailable).toBe(10);
  });

  it('POST /api/bookings/:id/cancel for an event that has already started returns 409 CONFLICT', async () => {
    const owner = await registerUserAndLogin('owner@example.com', 'Booking Owner');
    const startedEvent = await seedEvent({
      dateTime: pastDate(1),
      price: 1500,
      seatsAvailable: 8,
    });
    const booking = await seedBooking(owner.id, startedEvent.id, {
      tickets: 2,
      totalPrice: 3000,
      status: 'CONFIRMED',
    });

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${owner.token}`);

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: {
        code: 'CONFLICT',
        message: expect.any(String),
      },
    });

    const unchangedBooking = await testPrisma.booking.findUnique({ where: { id: booking.id } });
    expect(unchangedBooking?.status).toBe('CONFIRMED');

    const unchangedEvent = await testPrisma.event.findUnique({ where: { id: startedEvent.id } });
    expect(unchangedEvent?.seatsAvailable).toBe(8);
  });

  it("GET /api/bookings/me returns only the logged-in user's bookings with the event details", async () => {
    const user1 = await registerUserAndLogin('user1@example.com', 'User One');
    const user2 = await registerUserAndLogin('user2@example.com', 'User Two');

    const event1 = await seedEvent({
      code: 'EVT-ME-001',
      name: 'Jazz Night',
      venue: 'Blue Hall',
      price: 2000,
      seatsAvailable: 50,
    });
    const event2 = await seedEvent({
      code: 'EVT-ME-002',
      name: 'Tech Conf',
      venue: 'Expo Center',
      price: 5000,
      seatsAvailable: 80,
    });

    const booking1 = await seedBooking(user1.id, event1.id, {
      tickets: 2,
      totalPrice: 4000,
      status: 'CONFIRMED',
    });
    await seedBooking(user2.id, event2.id, {
      tickets: 1,
      totalPrice: 5000,
      status: 'CONFIRMED',
    });

    const response = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${user1.token}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body).toHaveLength(1);
    expect(response.body[0]).toMatchObject({
      id: booking1.id,
      userId: user1.id,
      eventId: event1.id,
      tickets: 2,
      totalPrice: 4000,
      status: 'CONFIRMED',
      event: expect.objectContaining({
        id: event1.id,
        code: 'EVT-ME-001',
        name: 'Jazz Night',
        venue: 'Blue Hall',
        price: 2000,
      }),
    });
  });
});
