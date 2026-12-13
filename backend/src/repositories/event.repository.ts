import {
  Prisma,
  type Event,
  type EventCategory,
  type PrismaClient,
} from '../generated/prisma/client';
import { ConflictError, NotFoundError } from '../errors/app.error';

export interface CreateEventRecordInput {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: Date;
  price: number;
  seatsAvailable: number;
}

export type UpdateEventRecordInput = Partial<CreateEventRecordInput>;

export interface EventRepository {
  create(data: CreateEventRecordInput): Promise<Event>;
  findUpcoming(now: Date): Promise<Event[]>;
  update(id: string, data: UpdateEventRecordInput): Promise<Event>;
  delete(id: string): Promise<void>;
  addSeats(id: string, seats: number): Promise<Event>;
}

function mapPrismaEventError(err: unknown): never {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      throw new ConflictError('An event with this code already exists');
    }
    if (err.code === 'P2025') {
      throw new NotFoundError('Event not found');
    }
  }
  throw err;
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
        mapPrismaEventError(err);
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

    async update(id: string, data: UpdateEventRecordInput): Promise<Event> {
      try {
        return await prisma.event.update({
          where: { id },
          data,
        });
      } catch (err: unknown) {
        mapPrismaEventError(err);
      }
    },

    async delete(id: string): Promise<void> {
      try {
        await prisma.event.delete({
          where: { id },
        });
      } catch (err: unknown) {
        mapPrismaEventError(err);
      }
    },

    async addSeats(id: string, seats: number): Promise<Event> {
      try {
        return await prisma.event.update({
          where: { id },
          data: {
            seatsAvailable: {
              increment: seats,
            },
          },
        });
      } catch (err: unknown) {
        mapPrismaEventError(err);
      }
    },
  };
}
