import bcrypt from 'bcrypt';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../src/app';
import type { EventCategory } from '../../src/generated/prisma/client';
import { resetDatabase, testPrisma } from '../helpers/testDb';

const DEFAULT_PASSWORD = 'StrongPassword123!';
const BCRYPT_SALT_ROUNDS = 10;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function futureDate(daysFromNow = 7): Date {
  return new Date(Date.now() + daysFromNow * MS_PER_DAY);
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

async function seedEvent(overrides: EventSeedOptions = {}) {
  return testPrisma.event.create({
    data: {
      code: overrides.code ?? 'EVT-ADMIN-001',
      name: overrides.name ?? 'Summer Rock Concert',
      venue: overrides.venue ?? 'Grand Arena',
      category: overrides.category ?? 'CONCERT',
      dateTime: overrides.dateTime ?? futureDate(7),
      price: overrides.price ?? 2500,
      seatsAvailable: overrides.seatsAvailable ?? 100,
    },
  });
}

async function createAdminAndLogin(email = 'admin@example.com'): Promise<string> {
  const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, BCRYPT_SALT_ROUNDS);
  await testPrisma.user.create({
    data: {
      name: 'Admin User',
      email,
      passwordHash,
      role: 'ADMIN',
    },
  });

  const loginResponse = await request(app).post('/api/auth/login').send({
    email,
    password: DEFAULT_PASSWORD,
  });
  expect(loginResponse.status).toBe(200);
  expect(typeof loginResponse.body.token).toBe('string');

  return loginResponse.body.token as string;
}

async function registerUserAndLogin(email = 'user@example.com'): Promise<string> {
  const registerResponse = await request(app).post('/api/auth/register').send({
    name: 'Regular User',
    email,
    password: DEFAULT_PASSWORD,
  });
  expect(registerResponse.status).toBe(201);

  const loginResponse = await request(app).post('/api/auth/login').send({
    email,
    password: DEFAULT_PASSWORD,
  });
  expect(loginResponse.status).toBe(200);
  expect(typeof loginResponse.body.token).toBe('string');

  return loginResponse.body.token as string;
}

describe('Events update, delete, and add-seats', () => {
  beforeEach(resetDatabase);

  afterAll(async () => {
    await testPrisma.$disconnect();
  });

  it('PUT /api/events/:id with an admin token updates the event and returns 200', async () => {
    const token = await createAdminAndLogin();
    const event = await seedEvent({ name: 'Original Concert', price: 2500 });

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Updated Concert', price: 3200 });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: event.id,
      code: event.code,
      name: 'Updated Concert',
      venue: event.venue,
      price: 3200,
      seatsAvailable: event.seatsAvailable,
    });

    const updated = await testPrisma.event.findUnique({ where: { id: event.id } });
    expect(updated?.name).toBe('Updated Concert');
    expect(updated?.price).toBe(3200);
  });

  it('PUT /api/events/:id with a code already used by another event returns 409 CONFLICT', async () => {
    const token = await createAdminAndLogin();
    const firstEvent = await seedEvent({ code: 'EVT-CODE-001', name: 'First Event' });
    const secondEvent = await seedEvent({ code: 'EVT-CODE-002', name: 'Second Event' });

    const response = await request(app)
      .put(`/api/events/${secondEvent.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ code: firstEvent.code });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: {
        code: 'CONFLICT',
        message: expect.any(String),
      },
    });

    const unchanged = await testPrisma.event.findUnique({ where: { id: secondEvent.id } });
    expect(unchanged?.code).toBe('EVT-CODE-002');
  });

  it('PUT /api/events/:id with a USER token returns 403 FORBIDDEN', async () => {
    const token = await registerUserAndLogin();
    const event = await seedEvent({ name: 'Protected Event', price: 2000 });

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Unauthorized Update', price: 100 });

    expect(response.status).toBe(403);
    expect(response.body).toEqual({
      error: {
        code: 'FORBIDDEN',
        message: expect.any(String),
      },
    });

    const unchanged = await testPrisma.event.findUnique({ where: { id: event.id } });
    expect(unchanged?.name).toBe('Protected Event');
    expect(unchanged?.price).toBe(2000);
  });

  it('DELETE /api/events/:id with an admin token returns 204 and removes the event', async () => {
    const token = await createAdminAndLogin();
    const event = await seedEvent();

    const response = await request(app)
      .delete(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(204);

    const deleted = await testPrisma.event.findUnique({ where: { id: event.id } });
    expect(deleted).toBeNull();
  });

  it('DELETE /api/events/:id with a USER token returns 403 FORBIDDEN', async () => {
    const token = await registerUserAndLogin();
    const event = await seedEvent();

    const response = await request(app)
      .delete(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(403);
    expect(response.body).toEqual({
      error: {
        code: 'FORBIDDEN',
        message: expect.any(String),
      },
    });

    const existing = await testPrisma.event.findUnique({ where: { id: event.id } });
    expect(existing).not.toBeNull();
  });

  it('POST /api/events/:id/add-seats with an admin token increases seatsAvailable by the given amount and returns 200', async () => {
    const token = await createAdminAndLogin();
    const event = await seedEvent({ seatsAvailable: 100 });

    const response = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${token}`)
      .send({ seats: 50 });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: event.id,
      seatsAvailable: 150,
    });

    const updated = await testPrisma.event.findUnique({ where: { id: event.id } });
    expect(updated?.seatsAvailable).toBe(150);
  });

  it('POST /api/events/:id/add-seats with seats: 0 or a negative number returns 400 VALIDATION_ERROR', async () => {
    const token = await createAdminAndLogin();
    const event = await seedEvent({ seatsAvailable: 100 });

    for (const invalidSeats of [0, -10]) {
      const response = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${token}`)
        .send({ seats: invalidSeats });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        error: {
          code: 'VALIDATION_ERROR',
          message: expect.any(String),
        },
      });

      const unchanged = await testPrisma.event.findUnique({ where: { id: event.id } });
      expect(unchanged?.seatsAvailable).toBe(100);
    }
  });

  it('PUT or DELETE on a nonexistent event id returns 404 NOT_FOUND', async () => {
    const token = await createAdminAndLogin();
    const missingId = 'nonexistent-event-id';

    const putResponse = await request(app)
      .put(`/api/events/${missingId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Ghost Event' });

    expect(putResponse.status).toBe(404);
    expect(putResponse.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: expect.any(String),
      },
    });

    const deleteResponse = await request(app)
      .delete(`/api/events/${missingId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(deleteResponse.status).toBe(404);
    expect(deleteResponse.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: expect.any(String),
      },
    });
  });
});
