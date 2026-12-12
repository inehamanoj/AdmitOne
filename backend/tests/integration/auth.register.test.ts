import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../src/app';
import { resetDatabase, testPrisma } from '../helpers/testDb';

describe('POST /api/auth/register', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await testPrisma.$disconnect();
  });

  it('creates a user and returns 201 without exposing the password hash', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'StrongPassword123!',
    });

    expect(response.status).toBe(201);
    expect(response.body).toHaveProperty('id');
    expect(response.body).toHaveProperty('email', 'ada@example.com');
    expect(response.body).not.toHaveProperty('passwordHash');
    expect(response.body).not.toHaveProperty('password');
  });

  it('rejects registration with an invalid email and returns 400', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Test',
      email: 'not-an-email',
      password: 'longenough1',
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: {
        code: expect.stringMatching(/\S+/),
        message: expect.stringMatching(/\S+/),
      },
    });

    const userCount = await testPrisma.user.count();
    expect(userCount).toBe(0);
  });

  it('rejects a malformed JSON body with 400 VALIDATION_ERROR', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send('{ name: ');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        message: expect.any(String),
      },
    });

    const userCount = await testPrisma.user.count();
    expect(userCount).toBe(0);
  });

  it('rejects a password shorter than 8 characters with 400 VALIDATION_ERROR', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Test',
      email: 'short@example.com',
      password: 'short7c',
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        message: expect.any(String),
      },
    });

    const userCount = await testPrisma.user.count();
    expect(userCount).toBe(0);
  });

  it('rejects a duplicate email with 409 CONFLICT', async () => {
    const firstResponse = await request(app).post('/api/auth/register').send({
      name: 'First',
      email: 'dup@example.com',
      password: 'longenough1',
    });
    expect(firstResponse.status).toBe(201);

    const secondResponse = await request(app).post('/api/auth/register').send({
      name: 'Second',
      email: 'dup@example.com',
      password: 'longenough1',
    });

    expect(secondResponse.status).toBe(409);
    expect(secondResponse.body).toEqual({
      error: {
        code: 'CONFLICT',
        message: expect.any(String),
      },
    });

    const userCount = await testPrisma.user.count({
      where: { email: 'dup@example.com' },
    });
    expect(userCount).toBe(1);
  });
});
