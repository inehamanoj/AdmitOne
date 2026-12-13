import { EventCategory, type Event } from '../generated/prisma/client';
import type {
  EventRepository,
  SearchEventsCriteria,
  UpdateEventRecordInput,
} from '../repositories/event.repository';
import type { EventCategoryInput } from '../schemas/event.schema';

const EVENT_CATEGORY_MAP: Record<EventCategoryInput, EventCategory> = {
  concert: EventCategory.CONCERT,
  conference: EventCategory.CONFERENCE,
  sports: EventCategory.SPORTS,
  theatre: EventCategory.THEATRE,
};

export interface CreateEventInput {
  name: string;
  code: string;
  venue: string;
  category: EventCategoryInput;
  dateTime: Date;
  price: number;
  seatsAvailable: number;
}

export type UpdateEventInput = Partial<CreateEventInput>;

export interface SearchEventsInput {
  name?: string;
  venue?: string;
  category?: EventCategoryInput;
  from?: Date;
  to?: Date;
  minPrice?: number;
  maxPrice?: number;
}

export interface EventService {
  createEvent(input: CreateEventInput): Promise<Event>;
  listUpcomingEvents(): Promise<Event[]>;
  searchEvents(input: SearchEventsInput): Promise<Event[]>;
  updateEvent(id: string, input: UpdateEventInput): Promise<Event>;
  deleteEvent(id: string): Promise<void>;
  addSeats(id: string, seats: number): Promise<Event>;
}

/**
 * Creates the event service with an injected event repository.
 */
export function createEventService(eventRepository: EventRepository): EventService {
  return {
    /**
     * Creates a new event, mapping the lowercase category to the Prisma enum.
     */
    async createEvent(input: CreateEventInput): Promise<Event> {
      return eventRepository.create({
        name: input.name,
        code: input.code,
        venue: input.venue,
        category: EVENT_CATEGORY_MAP[input.category],
        dateTime: input.dateTime,
        price: input.price,
        seatsAvailable: input.seatsAvailable,
      });
    },

    /**
     * Returns all events scheduled after the current server time.
     */
    async listUpcomingEvents(): Promise<Event[]> {
      return eventRepository.findUpcoming(new Date());
    },

    /**
     * Searches upcoming events matching all provided filter criteria.
     */
    async searchEvents(input: SearchEventsInput): Promise<Event[]> {
      const criteria: SearchEventsCriteria = {
        now: new Date(),
      };
      if (input.name !== undefined) criteria.name = input.name;
      if (input.venue !== undefined) criteria.venue = input.venue;
      if (input.category !== undefined) criteria.category = EVENT_CATEGORY_MAP[input.category];
      if (input.from !== undefined) criteria.from = input.from;
      if (input.to !== undefined) criteria.to = input.to;
      if (input.minPrice !== undefined) criteria.minPrice = input.minPrice;
      if (input.maxPrice !== undefined) criteria.maxPrice = input.maxPrice;

      return eventRepository.search(criteria);
    },

    /**
     * Updates an existing event by id with the provided partial fields.
     */
    async updateEvent(id: string, input: UpdateEventInput): Promise<Event> {
      const data: UpdateEventRecordInput = {};
      if (input.name !== undefined) data.name = input.name;
      if (input.code !== undefined) data.code = input.code;
      if (input.venue !== undefined) data.venue = input.venue;
      if (input.category !== undefined) data.category = EVENT_CATEGORY_MAP[input.category];
      if (input.dateTime !== undefined) data.dateTime = input.dateTime;
      if (input.price !== undefined) data.price = input.price;
      if (input.seatsAvailable !== undefined) data.seatsAvailable = input.seatsAvailable;

      return eventRepository.update(id, data);
    },

    /**
     * Deletes an event by id.
     */
    async deleteEvent(id: string): Promise<void> {
      return eventRepository.delete(id);
    },

    /**
     * Atomically increments available seats for an event.
     */
    async addSeats(id: string, seats: number): Promise<Event> {
      return eventRepository.addSeats(id, seats);
    },
  };
}
