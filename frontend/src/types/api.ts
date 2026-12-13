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

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
  };
}
