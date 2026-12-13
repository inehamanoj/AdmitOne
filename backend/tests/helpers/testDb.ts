import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client';

const testDatabaseUrl = process.env['TEST_DATABASE_URL'];

if (!testDatabaseUrl) {
  throw new Error('TEST_DATABASE_URL must be set to run integration tests');
}

const adapter = new PrismaPg({ connectionString: testDatabaseUrl });

export const testPrisma = new PrismaClient({ adapter });

export async function resetDatabase(): Promise<void> {
  await testPrisma.booking.deleteMany();
  await testPrisma.event.deleteMany();
  await testPrisma.user.deleteMany();
}
