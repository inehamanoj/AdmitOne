import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { ApiError } from '../api/client';
import { listUpcomingEvents, searchEvents } from '../api/events';
import { BookingModal } from '../components/BookingModal';
import { EventCard } from '../components/EventCard';
import {
  EventSearchPanel,
  INITIAL_FILTERS,
  type FilterFormState,
} from '../components/EventSearchPanel';
import type { LayoutOutletContext } from '../components/Layout';
import { OptionalEffectBoundary } from '../components/reactbits/OptionalEffectBoundary';
import ShinyText from '../components/reactbits/ShinyText';
import { useTheme } from '../context/ThemeContext';
import type { BookingItem, EventItem, EventSearchQuery } from '../types/api';
import { formatPriceFromCents } from '../utils/format';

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
  const outletContext = useOutletContext<LayoutOutletContext | undefined>();
  const mobileSearchOpen = outletContext?.mobileSearchOpen ?? false;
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

  const buildSearchQuery = (targetFilters: FilterFormState = filters): EventSearchQuery | null => {
    setFilterError(null);

    const minCents = parseDollarsToCents(targetFilters.minPriceDollars);
    const maxCents = parseDollarsToCents(targetFilters.maxPriceDollars);

    if (Number.isNaN(minCents) || Number.isNaN(maxCents)) {
      setFilterError('Price filters must be non-negative numbers.');
      return null;
    }

    if (minCents !== null && maxCents !== null && minCents > maxCents) {
      setFilterError('Minimum price cannot exceed maximum price.');
      return null;
    }

    if (targetFilters.fromDate && targetFilters.toDate && targetFilters.fromDate > targetFilters.toDate) {
      setFilterError('Start date cannot be after end date.');
      return null;
    }

    const query: EventSearchQuery = {};
    if (targetFilters.name.trim()) query.name = targetFilters.name.trim();
    if (targetFilters.venue.trim()) query.venue = targetFilters.venue.trim();
    if (targetFilters.category) query.category = targetFilters.category;
    if (targetFilters.fromDate) {
      query.from = new Date(`${targetFilters.fromDate}T00:00:00`).toISOString();
    }
    if (targetFilters.toDate) {
      query.to = new Date(`${targetFilters.toDate}T23:59:59.999`).toISOString();
    }
    if (minCents !== null) query.minPrice = minCents;
    if (maxCents !== null) query.maxPrice = maxCents;

    return query;
  };

  const runSearch = async (query: EventSearchQuery) => {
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

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = buildSearchQuery(filters);
    if (!query) {
      return;
    }

    await runSearch(query);
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    setFilterError(null);
    void loadUpcoming();
  };

  const handleRemoveFilter = (key: keyof FilterFormState) => {
    const nextFilters: FilterFormState = {
      ...filters,
      [key]: '',
    };
    setFilters(nextFilters);
    setFilterError(null);

    if (!hasSearched) {
      return;
    }

    const hasRemaining = Object.values(nextFilters).some((val) => val.trim() !== '');
    if (!hasRemaining) {
      void loadUpcoming();
      return;
    }

    const query = buildSearchQuery(nextFilters);
    if (query) {
      void runSearch(query);
    }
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

  const shinyBaseColor = theme === 'dark' ? '#F5EFE4' : '#18181B';
  const shinyAccentColor = theme === 'dark' ? '#EDA32A' : '#82202E';
  const hasActiveFilterValue = Object.values(filters).some((val) => val.trim() !== '');
  const showSearchOnMobile =
    mobileSearchOpen || hasSearched || Boolean(filterError) || hasActiveFilterValue;

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="hidden sm:block">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
          <h1 className="text-2xl font-bold tracking-[-0.02em] text-ink">
            <OptionalEffectBoundary fallback="Events">
              <ShinyText
                text="Events"
                color={shinyBaseColor}
                shineColor={shinyAccentColor}
                speed={1.6}
                shineWidth={45}
                trigger="view"
              />
            </OptionalEffectBoundary>
          </h1>
          {!isLoading && !errorMessage && (
            <p className="shrink-0 tabular-nums text-sm font-medium text-ink-muted">
              {events.length} {events.length === 1 ? 'event' : 'events'} found
            </p>
          )}
        </div>
        <p className="mt-1 text-sm text-ink-muted">
          {hasSearched ? 'Search results' : 'Upcoming events'}
        </p>
      </div>

      {bookingSuccess && (
        <div
          role="status"
          className="flex flex-col gap-2 rounded-2xl border border-success-border bg-success-surface px-4 py-3 text-sm text-success-surface-ink sm:flex-row sm:items-center sm:justify-between"
        >
          <span className="font-medium">{bookingSuccess}</span>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/bookings"
              className="inline-flex min-h-11 items-center font-semibold text-success-surface-ink underline hover:opacity-80"
            >
              View My Bookings
            </Link>
            <button
              type="button"
              onClick={() => setBookingSuccess(null)}
              className="inline-flex min-h-11 items-center text-xs font-semibold text-success-surface-ink hover:opacity-80"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <div className={showSearchOnMobile ? 'block' : 'hidden sm:block'}>
        <EventSearchPanel
          filters={filters}
          isLoading={isLoading}
          filterError={filterError}
          onChange={setFilters}
          onSubmit={handleSearch}
          onRemoveFilter={handleRemoveFilter}
          onClearAll={handleReset}
        />
      </div>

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
            className="mt-3 inline-flex min-h-11 items-center justify-center rounded-xl bg-danger-solid px-4 py-2 text-sm font-semibold text-danger-ink hover:bg-danger-solid-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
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
              className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-accent-ink hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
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
