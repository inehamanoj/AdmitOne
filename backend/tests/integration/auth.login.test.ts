import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../src/app';
import { resetDatabase, testPrisma } from '../helpers/testDb';

describe('POST /api/auth/login', () => {
  beforeEach(resetDatabase);

  afterAll(async () => {
    await testPrisma.$disconnect();
  });

  it('logs in with correct credentials and returns 200 with a token', async () => {
    const registerResponse = await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'StrongPassword123!',
    });
    expect(registerResponse.status).toBe(201);

    const response = await request(app).post('/api/auth/login').send({
      email: 'ada@example.com',
      password: 'StrongPassword123!',
    });

    expect(response.status).toBe(200);
    expect(typeof response.body.token).toBe('string');
    expect(response.body.token.trim().length).toBeGreaterThan(0);
  });

  it('rejects a wrong password with 401 UNAUTHORIZED', async () => {
    const registerResponse = await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'StrongPassword123!',
    });
    expect(registerResponse.status).toBe(201);

    const response = await request(app).post('/api/auth/login').send({
      email: 'ada@example.com',
      password: 'WrongPassword123!',
    });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      error: {
        code: 'UNAUTHORIZED',
        message: expect.any(String),
      },
    });
  });

  it('rejects an unknown email with 401 UNAUTHORIZED', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: 'unknown@example.com',
      password: 'StrongPassword123!',
    });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      error: {
        code: 'UNAUTHORIZED',
        message: expect.any(String),
      },
    });
  });
});
