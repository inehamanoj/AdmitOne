import {
  Prisma,
  type Event,
  type EventCategory,
  type PrismaClient,
} from '../generated/prisma/client';
import { ConflictError } from '../errors/app.error';

export interface CreateEventRecordInput {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: Date;
  price: number;
  seatsAvailable: number;
}

export interface EventRepository {
  create(data: CreateEventRecordInput): Promise<Event>;
  findUpcoming(now: Date): Promise<Event[]>;
}

/**
 * Creates a Prisma-backed event repository.
 */
export function createEventRepository(prisma: PrismaClient): EventRepository {
  return {
    async create(data: CreateEventRecordInput): Promise<Event> {
      try {
        return await prisma.event.create({
          data: {
            code: data.code,
            name: data.name,
            venue: data.venue,
            category: data.category,
            dateTime: data.dateTime,
            price: data.price,
            seatsAvailable: data.seatsAvailable,
          },
        });
      } catch (err: unknown) {
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
          throw new ConflictError('An event with this code already exists');
        }
        throw err;
      }
    },

    async findUpcoming(now: Date): Promise<Event[]> {
      return prisma.event.findMany({
        where: {
          dateTime: {
            gt: now,
          },
        },
        orderBy: {
          dateTime: 'asc',
        },
      });
    },
  };
}
