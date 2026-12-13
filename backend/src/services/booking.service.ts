import type { Booking } from '../generated/prisma/client';
import type { BookingRepository, BookingWithEvent } from '../repositories/booking.repository';

export interface BookingService {
  bookEvent(userId: string, eventId: string, tickets: number): Promise<Booking>;
  cancelBooking(userId: string, bookingId: string): Promise<Booking>;
  listMyBookings(userId: string): Promise<BookingWithEvent[]>;
}

/**
 * Creates the booking service with an injected booking repository.
 */
export function createBookingService(bookingRepository: BookingRepository): BookingService {
  return {
    /**
     * Books tickets for an upcoming event with atomic seat decrement and price snapshotting.
     */
    async bookEvent(userId: string, eventId: string, tickets: number): Promise<Booking> {
      return bookingRepository.createBooking({
        userId,
        eventId,
        tickets,
        now: new Date(),
      });
    },

    /**
     * Cancels a confirmed booking owned by the caller before the event starts.
     */
    async cancelBooking(userId: string, bookingId: string): Promise<Booking> {
      return bookingRepository.cancelBooking({
        bookingId,
        userId,
        now: new Date(),
      });
    },

    /**
     * Returns all bookings belonging to the caller, newest first.
     */
    async listMyBookings(userId: string): Promise<BookingWithEvent[]> {
      return bookingRepository.findByUserId(userId);
    },
  };
}
