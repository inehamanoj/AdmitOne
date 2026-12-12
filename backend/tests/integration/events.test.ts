import bcrypt from 'bcrypt';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../src/app';
import { resetDatabase, testPrisma } from '../helpers/testDb';

const DEFAULT_PASSWORD = 'StrongPassword123!';
const BCRYPT_SALT_ROUNDS = 10;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function futureIsoDate(daysFromNow = 7): string {
  return new Date(Date.now() + daysFromNow * MS_PER_DAY).toISOString();
}

function pastDate(daysAgo = 7): Date {
  return new Date(Date.now() - daysAgo * MS_PER_DAY);
}

function buildEventPayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    name: 'Summer Rock Concert',
    code: 'EVT-CONCERT-001',
    venue: 'Grand Arena',
    category: 'concert',
    dateTime: futureIsoDate(7),
    price: 2500,
    seatsAvailable: 120,
    ...overrides,
  };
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

describe('Events CRUD, admin guard, and upcoming list', () => {
  beforeEach(resetDatabase);

  afterAll(async () => {
    await testPrisma.$disconnect();
  });

  it('POST /api/events with an admin token creates an event and returns 201', async () => {
    const token = await createAdminAndLogin();
    const payload = buildEventPayload();

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send(payload);

    expect(response.status).toBe(201);
    expect(response.body).toHaveProperty('id');
    expect(response.body).toMatchObject({
      name: payload['name'],
      code: payload['code'],
      venue: payload['venue'],
      price: payload['price'],
      seatsAvailable: payload['seatsAvailable'],
    });

    const created = await testPrisma.event.findUnique({
      where: { code: payload['code'] as string },
    });
    expect(created).not.toBeNull();
    expect(created?.category).toBe('CONCERT');
  });

  it('POST /api/events with a USER token returns 403 FORBIDDEN', async () => {
    const token = await registerUserAndLogin();

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send(buildEventPayload({ code: 'EVT-CONCERT-002' }));

    expect(response.status).toBe(403);
    expect(response.body).toEqual({
      error: {
        code: 'FORBIDDEN',
        message: expect.any(String),
      },
    });

    const eventCount = await testPrisma.event.count();
    expect(eventCount).toBe(0);
  });

  it('POST /api/events without a token returns 401 UNAUTHORIZED', async () => {
    const response = await request(app)
      .post('/api/events')
      .send(buildEventPayload({ code: 'EVT-CONCERT-003' }));

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      error: {
        code: 'UNAUTHORIZED',
        message: expect.any(String),
      },
    });

    const eventCount = await testPrisma.event.count();
    expect(eventCount).toBe(0);
  });

  it('POST /api/events with a duplicate code returns 409 CONFLICT', async () => {
    const token = await createAdminAndLogin();
    const duplicateCode = 'EVT-DUP-001';

    await testPrisma.event.create({
      data: {
        name: 'Existing Event',
        code: duplicateCode,
        venue: 'Main Hall',
        category: 'CONCERT',
        dateTime: new Date(futureIsoDate(10)),
        price: 3000,
        seatsAvailable: 50,
      },
    });

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send(
        buildEventPayload({
          name: 'Duplicate Event',
          code: duplicateCode,
          venue: 'Other Hall',
          dateTime: futureIsoDate(14),
          seatsAvailable: 80,
        }),
      );

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: {
        code: 'CONFLICT',
        message: expect.any(String),
      },
    });

    const matchingCount = await testPrisma.event.count({
      where: { code: duplicateCode },
    });
    expect(matchingCount).toBe(1);
  });

  it('POST /api/events with an invalid category returns 400 VALIDATION_ERROR', async () => {
    const token = await createAdminAndLogin();

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send(
        buildEventPayload({
          name: 'Karaoke Night',
          code: 'EVT-KARAOKE-001',
          venue: 'Downtown Lounge',
          category: 'karaoke',
          price: 1500,
          seatsAvailable: 40,
        }),
      );

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        message: expect.any(String),
      },
    });

    const eventCount = await testPrisma.event.count();
    expect(eventCount).toBe(0);
  });

  it('GET /api/events lists only upcoming events', async () => {
    const token = await registerUserAndLogin();

    await testPrisma.event.create({
      data: {
        name: 'Past Tech Conference',
        code: 'EVT-PAST-001',
        venue: 'Convention Center',
        category: 'CONFERENCE',
        dateTime: pastDate(7),
        price: 5000,
        seatsAvailable: 200,
      },
    });

    const futureEvent = await testPrisma.event.create({
      data: {
        name: 'Upcoming Symphony',
        code: 'EVT-FUTURE-001',
        venue: 'Symphony Hall',
        category: 'THEATRE',
        dateTime: new Date(futureIsoDate(7)),
        price: 4500,
        seatsAvailable: 150,
      },
    });

    const response = await request(app).get('/api/events').set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body).toHaveLength(1);
    expect(response.body[0]).toMatchObject({
      id: futureEvent.id,
      code: futureEvent.code,
      name: futureEvent.name,
      venue: futureEvent.venue,
      price: futureEvent.price,
      seatsAvailable: futureEvent.seatsAvailable,
    });
  });
});
