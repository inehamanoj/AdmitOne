import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../api/client';
import { listUpcomingEvents, searchEvents } from '../api/events';
import { BookingModal } from '../components/BookingModal';
import { EventCard } from '../components/EventCard';
import { OptionalEffectBoundary } from '../components/reactbits/OptionalEffectBoundary';
import ShinyText from '../components/reactbits/ShinyText';
import { useTheme } from '../context/ThemeContext';
import type { BookingItem, EventCategoryInput, EventItem, EventSearchQuery } from '../types/api';
import { EVENT_CATEGORY_OPTIONS, formatPriceFromCents } from '../utils/format';

interface FilterFormState {
  name: string;
  venue: string;
  category: '' | EventCategoryInput;
  fromDate: string;
  toDate: string;
  minPriceDollars: string;
  maxPriceDollars: string;
}

const INITIAL_FILTERS: FilterFormState = {
  name: '',
  venue: '',
  category: '',
  fromDate: '',
  toDate: '',
  minPriceDollars: '',
  maxPriceDollars: '',
};

function parseDollarsToCents(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  const value = Number(trimmed);
  if (!Number.isFinite(value) || value < 0) {
    return NaN;
  }
  return Math.round(value * 100);
}

export function EventsPage() {
  const { theme } = useTheme();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<FilterFormState>(INITIAL_FILTERS);
  const [filterError, setFilterError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNowMs(Date.now());
    }, 30_000);
    return () => window.clearInterval(intervalId);
  }, []);

  const loadUpcoming = useCallback(async (signal?: AbortSignal) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await listUpcomingEvents(signal);
      setEvents(data);
      setHasSearched(false);
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setErrorMessage(
        err instanceof ApiError ? err.message : 'Could not load upcoming events.',
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    listUpcomingEvents(controller.signal)
      .then((data) => {
        setEvents(data);
        setHasSearched(false);
        setErrorMessage(null);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        setErrorMessage(
          err instanceof ApiError ? err.message : 'Could not load upcoming events.',
        );
        setIsLoading(false);
      });
    return () => controller.abort();
  }, []);

  const buildSearchQuery = (): EventSearchQuery | null => {
    setFilterError(null);

    const minCents = parseDollarsToCents(filters.minPriceDollars);
    const maxCents = parseDollarsToCents(filters.maxPriceDollars);

    if (Number.isNaN(minCents) || Number.isNaN(maxCents)) {
      setFilterError('Price filters must be non-negative numbers.');
      return null;
    }

    if (minCents !== null && maxCents !== null && minCents > maxCents) {
      setFilterError('Minimum price cannot exceed maximum price.');
      return null;
    }

    if (filters.fromDate && filters.toDate && filters.fromDate > filters.toDate) {
      setFilterError('Start date cannot be after end date.');
      return null;
    }

    const query: EventSearchQuery = {};
    if (filters.name.trim()) query.name = filters.name.trim();
    if (filters.venue.trim()) query.venue = filters.venue.trim();
    if (filters.category) query.category = filters.category;
    if (filters.fromDate) {
      query.from = new Date(`${filters.fromDate}T00:00:00`).toISOString();
    }
    if (filters.toDate) {
      query.to = new Date(`${filters.toDate}T23:59:59.999`).toISOString();
    }
    if (minCents !== null) query.minPrice = minCents;
    if (maxCents !== null) query.maxPrice = maxCents;

    return query;
  };

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = buildSearchQuery();
    if (!query) {
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    try {
      const results = await searchEvents(query);
      setEvents(results);
      setHasSearched(true);
    } catch (err: unknown) {
      setErrorMessage(err instanceof ApiError ? err.message : 'Search failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    setFilterError(null);
    void loadUpcoming();
  };

  const handleRetry = () => {
    if (hasSearched) {
      const query = buildSearchQuery();
      if (query) {
        setIsLoading(true);
        setErrorMessage(null);
        void searchEvents(query)
          .then((results) => setEvents(results))
          .catch((err: unknown) =>
            setErrorMessage(err instanceof ApiError ? err.message : 'Search failed.'),
          )
          .finally(() => setIsLoading(false));
        return;
      }
    }
    void loadUpcoming();
  };

  const handleBooked = (booking: BookingItem, bookedEvent: EventItem) => {
    setEvents((prev) =>
      prev.map((item) =>
        item.id === bookedEvent.id
          ? { ...item, seatsAvailable: Math.max(0, item.seatsAvailable - booking.tickets) }
          : item,
      ),
    );
    setSelectedEvent(null);
    setBookingSuccess(
      `Booked ${booking.tickets} ${booking.tickets === 1 ? 'ticket' : 'tickets'} for ${bookedEvent.name} (${formatPriceFromCents(booking.totalPrice)}).`,
    );
  };

  const shinyBaseColor = theme === 'dark' ? '#F5EFE4' : '#1F1814';
  const shinyAccentColor = theme === 'dark' ? '#EDA32A' : '#82202E';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
            Box Office Schedule
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-ink">
            <OptionalEffectBoundary fallback="Upcoming Events">
              <ShinyText
                text="Upcoming Events"
                color={shinyBaseColor}
                shineColor={shinyAccentColor}
                speed={1.6}
                shineWidth={45}
                trigger="view"
              />
            </OptionalEffectBoundary>
          </h1>
          <div
            aria-hidden="true"
            className="mt-2 h-0.5 w-16 bg-highlight"
          />
        </div>
        {!isLoading && !errorMessage && (
          <p className="tabular-nums text-sm font-medium text-ink-muted">
            {events.length} {events.length === 1 ? 'event' : 'events'} found
          </p>
        )}
      </div>

      {bookingSuccess && (
        <div
          role="status"
          className="flex flex-col gap-2 rounded-2xl border border-success-border bg-success-surface px-4 py-3 text-sm text-success-surface-ink sm:flex-row sm:items-center sm:justify-between"
        >
          <span className="font-medium">{bookingSuccess}</span>
          <div className="flex items-center gap-3">
            <Link
              to="/bookings"
              className="font-semibold text-success-surface-ink underline hover:opacity-80"
            >
              View My Bookings
            </Link>
            <button
              type="button"
              onClick={() => setBookingSuccess(null)}
              className="text-xs font-semibold text-success-surface-ink hover:opacity-80"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <section
        aria-label="Search and filter events"
        className="rounded-2xl border border-border bg-surface p-4 shadow-card transition-colors motion-reduce:transition-none sm:p-5"
      >
        <form onSubmit={handleSearch} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="filter-name" className="block text-xs font-semibold text-ink-muted">
                Event name
              </label>
              <input
                id="filter-name"
                type="text"
                value={filters.name}
                onChange={(e) => setFilters((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="Symphony, Summit..."
                className="mt-1 w-full rounded-xl border border-border bg-surface-subtle px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface-raised focus:outline-none focus:ring-2 focus:ring-focus-ring/20"
              />
            </div>

            <div>
              <label htmlFor="filter-venue" className="block text-xs font-semibold text-ink-muted">
                Venue
              </label>
              <input
                id="filter-venue"
                type="text"
                value={filters.venue}
                onChange={(e) => setFilters((prev) => ({ ...prev, venue: e.target.value }))}
                placeholder="Arena, Playhouse..."
                className="mt-1 w-full rounded-xl border border-border bg-surface-subtle px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface-raised focus:outline-none focus:ring-2 focus:ring-focus-ring/20"
              />
            </div>

            <div>
              <label
                htmlFor="filter-category"
                className="block text-xs font-semibold text-ink-muted"
              >
                Category
              </label>
              <select
                id="filter-category"
                value={filters.category}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    category: e.target.value as FilterFormState['category'],
                  }))
                }
                className="mt-1 w-full rounded-xl border border-border bg-surface-subtle px-3 py-2 text-sm text-ink focus:border-accent focus:bg-surface-raised focus:outline-none focus:ring-2 focus:ring-focus-ring/20"
              >
                <option value="">All categories</option>
                {EVENT_CATEGORY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="filter-min-price"
                  className="block text-xs font-semibold text-ink-muted"
                >
                  Min ($)
                </label>
                <input
                  id="filter-min-price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={filters.minPriceDollars}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, minPriceDollars: e.target.value }))
                  }
                  placeholder="0"
                  className="mt-1 w-full rounded-xl border border-border bg-surface-subtle px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface-raised focus:outline-none focus:ring-2 focus:ring-focus-ring/20"
                />
              </div>

              <div>
                <label
                  htmlFor="filter-max-price"
                  className="block text-xs font-semibold text-ink-muted"
                >
                  Max ($)
                </label>
                <input
                  id="filter-max-price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={filters.maxPriceDollars}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, maxPriceDollars: e.target.value }))
                  }
                  placeholder="250"
                  className="mt-1 w-full rounded-xl border border-border bg-surface-subtle px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface-raised focus:outline-none focus:ring-2 focus:ring-focus-ring/20"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-border pt-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
              <div>
                <label htmlFor="filter-from" className="block text-xs font-semibold text-ink-muted">
                  From date
                </label>
                <input
                  id="filter-from"
                  type="date"
                  value={filters.fromDate}
                  onChange={(e) => setFilters((prev) => ({ ...prev, fromDate: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-border bg-surface-subtle px-3 py-2 text-sm text-ink focus:border-accent focus:bg-surface-raised focus:outline-none focus:ring-2 focus:ring-focus-ring/20"
                />
              </div>

              <div>
                <label htmlFor="filter-to" className="block text-xs font-semibold text-ink-muted">
                  To date
                </label>
                <input
                  id="filter-to"
                  type="date"
                  value={filters.toDate}
                  onChange={(e) => setFilters((prev) => ({ ...prev, toDate: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-border bg-surface-subtle px-3 py-2 text-sm text-ink focus:border-accent focus:bg-surface-raised focus:outline-none focus:ring-2 focus:ring-focus-ring/20"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold text-ink-muted transition-colors motion-reduce:transition-none hover:border-ink hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                Reset
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="rounded-xl bg-ink px-5 py-2 text-sm font-semibold text-bg transition-colors motion-reduce:transition-none hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                Search events
              </button>
            </div>
          </div>

          {filterError && (
            <p role="alert" className="text-xs font-medium text-danger">
              {filterError}
            </p>
          )}
        </form>
      </section>

      {isLoading ? (
        <div
          aria-busy="true"
          aria-label="Loading upcoming events"
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-64 animate-pulse rounded-2xl border border-border bg-surface p-5"
            >
              <div className="h-5 w-24 rounded-full bg-surface-subtle" />
              <div className="mt-4 h-6 w-3/4 rounded bg-surface-subtle" />
              <div className="mt-4 h-4 w-1/2 rounded bg-surface-subtle" />
              <div className="mt-2 h-4 w-2/3 rounded bg-surface-subtle" />
            </div>
          ))}
        </div>
      ) : errorMessage ? (
        <div
          role="alert"
          className="rounded-2xl border border-danger-border bg-danger-surface p-6 text-center"
        >
          <p className="text-sm font-semibold text-danger-surface-ink">{errorMessage}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="mt-3 rounded-xl bg-danger-solid px-4 py-2 text-sm font-semibold text-danger-ink hover:bg-danger-solid-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            Try again
          </button>
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center shadow-card">
          <h2 className="text-lg font-bold text-ink">
            {hasSearched ? 'No matching events found' : 'No upcoming events scheduled'}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            {hasSearched
              ? 'Try widening your date range, price cap, or search keywords.'
              : 'Check back soon as new performances are added to the box office.'}
          </p>
          {hasSearched && (
            <button
              type="button"
              onClick={handleReset}
              className="mt-4 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-accent-ink hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              Show all upcoming events
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((eventItem) => (
            <EventCard
              key={eventItem.id}
              event={eventItem}
              nowMs={nowMs}
              onBook={(eventToBook) => {
                setBookingSuccess(null);
                setSelectedEvent(eventToBook);
              }}
            />
          ))}
        </div>
      )}

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onBooked={handleBooked}
        />
      )}
    </div>
  );
}
