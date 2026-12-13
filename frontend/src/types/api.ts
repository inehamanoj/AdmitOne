export type Role = 'USER' | 'ADMIN';

export type EventCategory = 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE';

export type EventCategoryInput = 'concert' | 'conference' | 'sports' | 'theatre';

export interface AuthUser {
  id: string;
  role: Role;
  exp: number;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface RegisterResponse {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
}

export interface EventItem {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  price: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

export interface EventSearchQuery {
  name?: string;
  venue?: string;
  category?: EventCategoryInput;
  from?: string;
  to?: string;
  minPrice?: number;
  maxPrice?: number;
}

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface BookingItem {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
}

export interface BookingEventSummary {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  price: number;
}

export interface BookingWithEvent extends BookingItem {
  event: BookingEventSummary;
}

export interface CreateEventPayload {
  code: string;
  name: string;
  venue: string;
  category: EventCategoryInput;
  dateTime: string;
  price: number;
  seatsAvailable: number;
}

export type UpdateEventPayload = Partial<CreateEventPayload>;

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
  };
}
