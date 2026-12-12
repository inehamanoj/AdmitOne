import { EventCategory, type Event } from '../generated/prisma/client';
import type { EventRepository } from '../repositories/event.repository';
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

export interface EventService {
  createEvent(input: CreateEventInput): Promise<Event>;
  listUpcomingEvents(): Promise<Event[]>;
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
  };
}
