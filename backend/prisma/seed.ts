import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcrypt';
import { EventCategory, PrismaClient, Role } from '../src/generated/prisma/client';

const BCRYPT_SALT_ROUNDS = 10;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function getRequiredEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.trim().length === 0) {
    throw new Error(`${name} environment variable is required`);
  }
  return value;
}

function offsetDays(days: number): Date {
  return new Date(Date.now() + days * MS_PER_DAY);
}

interface SeedEventData {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: Date;
  price: number;
  seatsAvailable: number;
}

async function main(): Promise<void> {
  const databaseUrl = getRequiredEnv('DATABASE_URL');
  const adminEmail = getRequiredEnv('ADMIN_EMAIL').trim().toLowerCase();
  const adminPassword = getRequiredEnv('ADMIN_PASSWORD');

  const adapter = new PrismaPg({ connectionString: databaseUrl });
  const prisma = new PrismaClient({ adapter });

  try {
    const passwordHash = await bcrypt.hash(adminPassword, BCRYPT_SALT_ROUNDS);

    await prisma.user.upsert({
      where: { email: adminEmail },
      update: {
        name: 'Admin User',
        passwordHash,
        role: Role.ADMIN,
      },
      create: {
        name: 'Admin User',
        email: adminEmail,
        passwordHash,
        role: Role.ADMIN,
      },
    });

    const events: SeedEventData[] = [
      {
        code: 'EVT-CONCERT-001',
        name: 'Northbridge Philharmonic: Autumn Nocturnes',
        venue: 'Meridian Concert Hall',
        category: EventCategory.CONCERT,
        dateTime: offsetDays(7),
        price: 4999,
        seatsAvailable: 120,
      },
      {
        code: 'EVT-CONF-001',
        name: 'Cloudcraft Engineering Conference',
        venue: 'Harborview Convention Centre',
        category: EventCategory.CONFERENCE,
        dateTime: offsetDays(14),
        price: 12900,
        seatsAvailable: 200,
      },
      {
        code: 'EVT-SPORTS-001',
        name: 'Westport Rovers vs. Eastgate United',
        venue: 'Crownbridge Stadium',
        category: EventCategory.SPORTS,
        dateTime: offsetDays(21),
        price: 7500,
        seatsAvailable: 350,
      },
      {
        code: 'EVT-THEATRE-001',
        name: 'Lanterns on Briar Street',
        venue: 'Alderwick Theatre',
        category: EventCategory.THEATRE,
        dateTime: offsetDays(30),
        price: 8500,
        seatsAvailable: 80,
      },
      {
        code: 'EVT-PAST-001',
        name: 'Maren Solberg Quartet: Acoustic Evening',
        venue: 'Crescent Concert Hall',
        category: EventCategory.CONCERT,
        dateTime: offsetDays(-7),
        price: 3500,
        seatsAvailable: 25,
      },
      {
        code: 'EVT-SOLDOUT-001',
        name: 'The Velvet Compass: A New Musical',
        venue: 'Bramwell Grand Theatre',
        category: EventCategory.THEATRE,
        dateTime: offsetDays(10),
        price: 9500,
        seatsAvailable: 0,
      },
    ];

    for (const event of events) {
      await prisma.event.upsert({
        where: { code: event.code },
        update: event,
        create: event,
      });
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err: unknown) => {
  process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(1);
});
