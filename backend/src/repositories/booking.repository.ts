import {
  BookingStatus,
  Prisma,
  type Booking,
  type EventCategory,
  type PrismaClient,
} from '../generated/prisma/client';
import { ConflictError, ForbiddenError, NotFoundError } from '../errors/app.error';

export interface CreateBookingRecordInput {
  userId: string;
  eventId: string;
  tickets: number;
  now: Date;
}

export interface CancelBookingRecordInput {
  bookingId: string;
  userId: string;
  now: Date;
}

export interface BookingEventSummary {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: Date;
  price: number;
}

export interface BookingWithEvent extends Booking {
  event: BookingEventSummary;
}

export interface BookingRepository {
  createBooking(input: CreateBookingRecordInput): Promise<Booking>;
  cancelBooking(input: CancelBookingRecordInput): Promise<Booking>;
  findByUserId(userId: string): Promise<BookingWithEvent[]>;
}

function mapPrismaBookingError(err: unknown): never {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      throw new ConflictError('Booking conflict');
    }
    if (err.code === 'P2025') {
      throw new NotFoundError('Booking not found');
    }
  }
  throw err;
}

/**
 * Creates a Prisma-backed booking repository with transactional seat management.
 */
export function createBookingRepository(prisma: PrismaClient): BookingRepository {
  return {
    async createBooking(input: CreateBookingRecordInput): Promise<Booking> {
      try {
        return await prisma.$transaction(async (tx) => {
          const updated = await tx.event.updateMany({
            where: {
              id: input.eventId,
              seatsAvailable: { gte: input.tickets },
              dateTime: { gt: input.now },
            },
            data: {
              seatsAvailable: { decrement: input.tickets },
            },
          });

          if (updated.count === 0) {
            const event = await tx.event.findUnique({
              where: { id: input.eventId },
              select: { id: true, dateTime: true },
            });

            if (!event) {
              throw new NotFoundError('Event not found');
            }
            if (event.dateTime <= input.now) {
              throw new ConflictError('Event has already started');
            }
            throw new ConflictError('Not enough seats available');
          }

          const event = await tx.event.findUnique({
            where: { id: input.eventId },
            select: { price: true },
          });

          if (!event) {
            throw new NotFoundError('Event not found');
          }

          return tx.booking.create({
            data: {
              userId: input.userId,
              eventId: input.eventId,
              tickets: input.tickets,
              totalPrice: event.price * input.tickets,
              bookedAt: input.now,
              status: BookingStatus.CONFIRMED,
            },
          });
        });
      } catch (err: unknown) {
        mapPrismaBookingError(err);
      }
    },

    async cancelBooking(input: CancelBookingRecordInput): Promise<Booking> {
      try {
        return await prisma.$transaction(async (tx) => {
          const booking = await tx.booking.findUnique({
            where: { id: input.bookingId },
            select: {
              id: true,
              userId: true,
              eventId: true,
              tickets: true,
            },
          });

          if (!booking) {
            throw new NotFoundError('Booking not found');
          }

          if (booking.userId !== input.userId) {
            throw new ForbiddenError('You do not have permission to cancel this booking');
          }

          const bookingUpdate = await tx.booking.updateMany({
            where: {
              id: input.bookingId,
              status: BookingStatus.CONFIRMED,
            },
            data: {
              status: BookingStatus.CANCELLED,
            },
          });

          if (bookingUpdate.count === 0) {
            throw new ConflictError('Booking is already cancelled');
          }

          const eventUpdate = await tx.event.updateMany({
            where: {
              id: booking.eventId,
              dateTime: { gt: input.now },
            },
            data: {
              seatsAvailable: { increment: booking.tickets },
            },
          });

          if (eventUpdate.count === 0) {
            throw new ConflictError('Cannot cancel booking for an event that has already started');
          }

          const updatedBooking = await tx.booking.findUnique({
            where: { id: input.bookingId },
          });

          if (!updatedBooking) {
            throw new NotFoundError('Booking not found');
          }

          return updatedBooking;
        });
      } catch (err: unknown) {
        mapPrismaBookingError(err);
      }
    },

    async findByUserId(userId: string): Promise<BookingWithEvent[]> {
      return prisma.booking.findMany({
        where: { userId },
        include: {
          event: {
            select: {
              id: true,
              code: true,
              name: true,
              venue: true,
              category: true,
              dateTime: true,
              price: true,
            },
          },
        },
        orderBy: {
          bookedAt: 'desc',
        },
      });
    },
  };
}
