import type {
  CreateEventPayload,
  EventItem,
  EventSearchQuery,
  UpdateEventPayload,
} from '../types/api';
import { apiRequest } from './client';

export function listUpcomingEvents(signal?: AbortSignal): Promise<EventItem[]> {
  return apiRequest<EventItem[]>('/events', { signal });
}

export function searchEvents(query: EventSearchQuery, signal?: AbortSignal): Promise<EventItem[]> {
  const params = new URLSearchParams();

  if (query.name) params.set('name', query.name);
  if (query.venue) params.set('venue', query.venue);
  if (query.category) params.set('category', query.category);
  if (query.from) params.set('from', query.from);
  if (query.to) params.set('to', query.to);
  if (query.minPrice !== undefined) params.set('minPrice', String(query.minPrice));
  if (query.maxPrice !== undefined) params.set('maxPrice', String(query.maxPrice));

  const queryString = params.toString();
  const path = queryString.length > 0 ? `/events/search?${queryString}` : '/events/search';
  return apiRequest<EventItem[]>(path, { signal });
}

export function createEvent(payload: CreateEventPayload): Promise<EventItem> {
  return apiRequest<EventItem>('/events', {
    method: 'POST',
    body: payload,
  });
}

export function updateEvent(id: string, payload: UpdateEventPayload): Promise<EventItem> {
  return apiRequest<EventItem>(`/events/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: payload,
  });
}

export async function deleteEvent(id: string): Promise<void> {
  await apiRequest<unknown>(`/events/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function addEventSeats(id: string, seats: number): Promise<EventItem> {
  return apiRequest<EventItem>(`/events/${encodeURIComponent(id)}/add-seats`, {
    method: 'POST',
    body: { seats },
  });
}
