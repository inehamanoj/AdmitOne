import 'dotenv/config';
import type { SignOptions } from 'jsonwebtoken';

const nodeEnv = process.env['NODE_ENV'] ?? 'development';

function getRequiredEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} environment variable is required`);
  }

  return value;
}

function getDatabaseUrl(): string {
  const varName = nodeEnv === 'test' ? 'TEST_DATABASE_URL' : 'DATABASE_URL';
  return getRequiredEnv(varName);
}

export const env = {
  nodeEnv,
  port: Number(process.env['PORT'] ?? 3000),
  databaseUrl: getDatabaseUrl(),
  jwtSecret: getRequiredEnv('JWT_SECRET'),
  jwtExpiresIn: (process.env['JWT_EXPIRES_IN'] ?? '1h') as NonNullable<SignOptions['expiresIn']>,
} as const;
