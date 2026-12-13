import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../src/app';
import type { EventCategory } from '../../src/generated/prisma/client';
import { resetDatabase, testPrisma } from '../helpers/testDb';

const DEFAULT_PASSWORD = 'StrongPassword123!';
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function futureDate(daysFromNow = 7): Date {
  return new Date(Date.now() + daysFromNow * MS_PER_DAY);
}

function pastDate(daysAgo = 7): Date {
  return new Date(Date.now() - daysAgo * MS_PER_DAY);
}

interface EventSeedOptions {
  code: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  dateTime?: Date;
  price?: number;
  seatsAvailable?: number;
}

async function seedEvent(overrides: EventSeedOptions) {
  return testPrisma.event.create({
    data: {
      code: overrides.code,
      name: overrides.name ?? 'Sample Event',
      venue: overrides.venue ?? 'Main Hall',
      category: overrides.category ?? 'CONCERT',
      dateTime: overrides.dateTime ?? futureDate(7),
      price: overrides.price ?? 2500,
      seatsAvailable: overrides.seatsAvailable ?? 100,
    },
  });
}

async function registerUserAndLogin(email = 'search-user@example.com'): Promise<string> {
  const registerResponse = await request(app).post('/api/auth/register').send({
    name: 'Search User',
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

describe('Events search filters', () => {
  beforeEach(resetDatabase);

  afterAll(async () => {
    await testPrisma.$disconnect();
  });

  it('GET /api/events/search filters by name (case-insensitive substring)', async () => {
    const token = await registerUserAndLogin();
    await seedEvent({ code: 'EVT-SEARCH-NAME-1', name: 'Summer Rock Concert' });
    await seedEvent({ code: 'EVT-SEARCH-NAME-2', name: 'Acoustic Rock Night' });
    await seedEvent({ code: 'EVT-SEARCH-NAME-3', name: 'Classical Jazz Gala' });

    const response = await request(app)
      .get('/api/events/search')
      .query({ name: 'rock' })
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body).toHaveLength(2);
    const codes = (response.body as Array<{ code: string }>).map((event) => event.code).sort();
    expect(codes).toEqual(['EVT-SEARCH-NAME-1', 'EVT-SEARCH-NAME-2']);
  });

  it('GET /api/events/search filters by venue', async () => {
    const token = await registerUserAndLogin();
    await seedEvent({ code: 'EVT-SEARCH-VENUE-1', venue: 'Madison Square Garden' });
    await seedEvent({ code: 'EVT-SEARCH-VENUE-2', venue: 'Royal Albert Hall' });

    const response = await request(app)
      .get('/api/events/search')
      .query({ venue: 'madison' })
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body).toHaveLength(1);
    expect(response.body[0]).toMatchObject({ code: 'EVT-SEARCH-VENUE-1' });
  });

  it('GET /api/events/search filters by category (lowercase input, e.g. category=concert)', async () => {
    const token = await registerUserAndLogin();
    await seedEvent({ code: 'EVT-SEARCH-CAT-1', category: 'CONCERT' });
    await seedEvent({ code: 'EVT-SEARCH-CAT-2', category: 'CONFERENCE' });
    await seedEvent({ code: 'EVT-SEARCH-CAT-3', category: 'SPORTS' });

    const response = await request(app)
      .get('/api/events/search')
      .query({ category: 'concert' })
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body).toHaveLength(1);
    expect(response.body[0]).toMatchObject({ code: 'EVT-SEARCH-CAT-1', category: 'CONCERT' });
  });

  it('GET /api/events/search filters by date range (from and to, ISO UTC)', async () => {
    const token = await registerUserAndLogin();
    await seedEvent({ code: 'EVT-SEARCH-DATE-1', dateTime: futureDate(2) });
    await seedEvent({ code: 'EVT-SEARCH-DATE-2', dateTime: futureDate(7) });
    await seedEvent({ code: 'EVT-SEARCH-DATE-3', dateTime: futureDate(15) });

    const response = await request(app)
      .get('/api/events/search')
      .query({
        from: futureDate(5).toISOString(),
        to: futureDate(10).toISOString(),
      })
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body).toHaveLength(1);
    expect(response.body[0]).toMatchObject({ code: 'EVT-SEARCH-DATE-2' });
  });

  it('GET /api/events/search filters by price range (minPrice and maxPrice in cents)', async () => {
    const token = await registerUserAndLogin();
    await seedEvent({ code: 'EVT-SEARCH-PRICE-1', price: 1000 });
    await seedEvent({ code: 'EVT-SEARCH-PRICE-2', price: 2000 });
    await seedEvent({ code: 'EVT-SEARCH-PRICE-3', price: 5000 });
    await seedEvent({ code: 'EVT-SEARCH-PRICE-4', price: 8000 });

    const response = await request(app)
      .get('/api/events/search')
      .query({ minPrice: 2000, maxPrice: 5000 })
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body).toHaveLength(2);
    const codes = (response.body as Array<{ code: string }>).map((event) => event.code).sort();
    expect(codes).toEqual(['EVT-SEARCH-PRICE-2', 'EVT-SEARCH-PRICE-3']);
  });

  it('GET /api/events/search combines filters with AND', async () => {
    const token = await registerUserAndLogin();
    await seedEvent({
      code: 'EVT-SEARCH-AND-MATCH',
      name: 'Indie Rock Live',
      venue: 'Grand Arena',
      category: 'CONCERT',
      dateTime: futureDate(7),
      price: 3000,
    });
    await seedEvent({
      code: 'EVT-SEARCH-AND-NAME',
      name: 'Indie Jazz Live',
      venue: 'Grand Arena',
      category: 'CONCERT',
      dateTime: futureDate(7),
      price: 3000,
    });
    await seedEvent({
      code: 'EVT-SEARCH-AND-VENUE',
      name: 'Indie Rock Live',
      venue: 'Small Club',
      category: 'CONCERT',
      dateTime: futureDate(7),
      price: 3000,
    });
    await seedEvent({
      code: 'EVT-SEARCH-AND-CAT',
      name: 'Indie Rock Live',
      venue: 'Grand Arena',
      category: 'THEATRE',
      dateTime: futureDate(7),
      price: 3000,
    });
    await seedEvent({
      code: 'EVT-SEARCH-AND-DATE',
      name: 'Indie Rock Live',
      venue: 'Grand Arena',
      category: 'CONCERT',
      dateTime: futureDate(20),
      price: 3000,
    });
    await seedEvent({
      code: 'EVT-SEARCH-AND-PRICE',
      name: 'Indie Rock Live',
      venue: 'Grand Arena',
      category: 'CONCERT',
      dateTime: futureDate(7),
      price: 9000,
    });

    const response = await request(app)
      .get('/api/events/search')
      .query({
        name: 'rock',
        venue: 'arena',
        category: 'concert',
        from: futureDate(5).toISOString(),
        to: futureDate(10).toISOString(),
        minPrice: 2000,
        maxPrice: 5000,
      })
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body).toHaveLength(1);
    expect(response.body[0]).toMatchObject({ code: 'EVT-SEARCH-AND-MATCH' });
  });

  it('GET /api/events/search returns only upcoming events, even if the date range includes past dates', async () => {
    const token = await registerUserAndLogin();
    await seedEvent({ code: 'EVT-SEARCH-PAST', dateTime: pastDate(5) });
    await seedEvent({ code: 'EVT-SEARCH-UPCOMING', dateTime: futureDate(5) });

    const response = await request(app)
      .get('/api/events/search')
      .query({
        from: pastDate(10).toISOString(),
        to: futureDate(10).toISOString(),
      })
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body).toHaveLength(1);
    expect(response.body[0]).toMatchObject({ code: 'EVT-SEARCH-UPCOMING' });
  });

  it('GET /api/events/search with an invalid category returns 400 VALIDATION_ERROR', async () => {
    const token = await registerUserAndLogin();

    const response = await request(app)
      .get('/api/events/search')
      .query({ category: 'festival' })
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        message: expect.any(String),
      },
    });
  });
});
