import type { BookingItem, BookingWithEvent } from '../types/api';
import { apiRequest } from './client';

export function bookEvent(eventId: string, tickets: number): Promise<BookingItem> {
  return apiRequest<BookingItem>(`/events/${encodeURIComponent(eventId)}/book`, {
    method: 'POST',
    body: { tickets },
  });
}

export function listMyBookings(signal?: AbortSignal): Promise<BookingWithEvent[]> {
  return apiRequest<BookingWithEvent[]>('/bookings/me', { signal });
}

export function cancelBooking(bookingId: string): Promise<BookingItem> {
  return apiRequest<BookingItem>(`/bookings/${encodeURIComponent(bookingId)}/cancel`, {
    method: 'POST',
  });
}
