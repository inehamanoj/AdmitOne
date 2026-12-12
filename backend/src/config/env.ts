import 'dotenv/config';

const nodeEnv = process.env['NODE_ENV'] ?? 'development';

function getDatabaseUrl(): string {
  const url = nodeEnv === 'test' ? process.env['TEST_DATABASE_URL'] : process.env['DATABASE_URL'];

  if (!url) {
    const varName = nodeEnv === 'test' ? 'TEST_DATABASE_URL' : 'DATABASE_URL';
    throw new Error(`${varName} environment variable is required`);
  }

  return url;
}

export const env = {
  nodeEnv,
  port: Number(process.env['PORT'] ?? 3000),
  databaseUrl: getDatabaseUrl(),
} as const;
