import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { cancelBooking, listMyBookings } from '../api/bookings';
import { ApiError } from '../api/client';
import type { BookingWithEvent } from '../types/api';
import {
  EVENT_CATEGORY_META,
  formatLocalDateTime,
  formatPriceFromCents,
} from '../utils/format';

interface AnimatingCardState {
  id: string;
  tx: number;
  ty: number;
}

type BinAnimationStyle = CSSProperties & {
  '--tx': string;
  '--ty': string;
};

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingWithEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [animatingCard, setAnimatingCard] = useState<AnimatingCardState | null>(null);
  const [isBinLidOpen, setIsBinLidOpen] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const binRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Map<string, HTMLElement>>(new Map());
  const pendingCancelRef = useRef<BookingWithEvent | null>(null);
  const animFallbackTimerRef = useRef<number | null>(null);
  const binLidTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNowMs(Date.now());
    }, 30_000);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    return () => {
      if (animFallbackTimerRef.current !== null) {
        window.clearTimeout(animFallbackTimerRef.current);
      }
      if (binLidTimerRef.current !== null) {
        window.clearTimeout(binLidTimerRef.current);
      }
    };
  }, []);

  const loadBookings = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await listMyBookings();
      setBookings(data);
    } catch (err: unknown) {
      setErrorMessage(err instanceof ApiError ? err.message : 'Could not load your bookings.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    listMyBookings(controller.signal)
      .then((data) => {
        setBookings(data);
        setErrorMessage(null);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        setErrorMessage(err instanceof ApiError ? err.message : 'Could not load your bookings.');
        setIsLoading(false);
      });
    return () => controller.abort();
  }, []);

  const completeCancelAnimation = useCallback((bookingId: string) => {
    const cancelledBooking = pendingCancelRef.current;
    if (!cancelledBooking || cancelledBooking.id !== bookingId) {
      return;
    }
    pendingCancelRef.current = null;

    if (animFallbackTimerRef.current !== null) {
      window.clearTimeout(animFallbackTimerRef.current);
      animFallbackTimerRef.current = null;
    }

    setAnimatingCard(null);
    setBookings((prev) => prev.filter((item) => item.id !== bookingId));

    if (binLidTimerRef.current !== null) {
      window.clearTimeout(binLidTimerRef.current);
    }
    setIsBinLidOpen(true);
    binLidTimerRef.current = window.setTimeout(() => {
      setIsBinLidOpen(false);
      binLidTimerRef.current = null;
    }, 450);

    setActionFeedback({
      type: 'success',
      message: `Cancelled ${cancelledBooking.tickets} ${cancelledBooking.tickets === 1 ? 'ticket' : 'tickets'} for ${cancelledBooking.event.name}. Seats have been returned.`,
    });
  }, []);

  const handleCancel = async (booking: BookingWithEvent) => {
    setActionFeedback(null);
    setCancellingId(booking.id);
    try {
      await cancelBooking(booking.id);
      const cardEl = cardRefs.current.get(booking.id);
      const binEl = binRef.current;

      if (cardEl && binEl) {
        const cardRect = cardEl.getBoundingClientRect();
        const binRect = binEl.getBoundingClientRect();
        const tx = binRect.left + binRect.width / 2 - (cardRect.left + cardRect.width / 2);
        const ty = binRect.top + binRect.height / 2 - (cardRect.top + cardRect.height / 2);

        pendingCancelRef.current = booking;
        setAnimatingCard({ id: booking.id, tx, ty });

        const prefersReducedMotion =
          typeof window.matchMedia === 'function' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const fallbackMs = prefersReducedMotion ? 260 : 680;
        animFallbackTimerRef.current = window.setTimeout(() => {
          completeCancelAnimation(booking.id);
        }, fallbackMs);
      } else {
        setBookings((prev) => prev.filter((item) => item.id !== booking.id));
        setActionFeedback({
          type: 'success',
          message: `Cancelled ${booking.tickets} ${booking.tickets === 1 ? 'ticket' : 'tickets'} for ${booking.event.name}. Seats have been returned.`,
        });
      }
    } catch (err: unknown) {
      setActionFeedback({
        type: 'error',
        message:
          err instanceof ApiError ? err.message : 'Unable to cancel this booking right now.',
      });
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-6 overflow-x-clip">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
            Your Passes
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-ink">
            My Bookings
          </h1>
        </div>
        {!isLoading && !errorMessage && (
          <div className="flex items-center gap-3">
            <p className="tabular-nums text-sm font-medium text-ink-muted">
              {bookings.length} {bookings.length === 1 ? 'booking' : 'bookings'}
            </p>
            <div
              ref={binRef}
              aria-hidden="true"
              className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-colors motion-reduce:transition-none ${
                isBinLidOpen
                  ? 'border-danger-border bg-danger-surface text-danger-surface-ink'
                  : 'border-border bg-surface text-ink-muted'
              }`}
            >
              <svg
                className="h-5 w-5 overflow-visible"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <g className={`bin-lid ${isBinLidOpen ? 'bin-lid-open' : ''}`}>
                  <path d="M3 6h18" />
                  <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                </g>
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                <path d="M10 11v6" />
                <path d="M14 11v6" />
              </svg>
            </div>
          </div>
        )}
      </div>

      {actionFeedback && (
        <div
          role={actionFeedback.type === 'error' ? 'alert' : 'status'}
          className={`flex flex-col gap-2 rounded-2xl border px-4 py-3 text-sm font-medium sm:flex-row sm:items-center sm:justify-between ${
            actionFeedback.type === 'success'
              ? 'border-success-border bg-success-surface text-success-surface-ink'
              : 'border-danger-border bg-danger-surface text-danger-surface-ink'
          }`}
        >
          <span>{actionFeedback.message}</span>
          <button
            type="button"
            onClick={() => setActionFeedback(null)}
            className="inline-flex min-h-11 shrink-0 items-center self-start text-xs font-semibold underline sm:self-auto"
          >
            Dismiss
          </button>
        </div>
      )}

      {isLoading ? (
        <div aria-busy="true" aria-label="Loading your bookings" className="space-y-4">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-36 animate-pulse rounded-2xl border border-border bg-surface p-5"
            >
              <div className="h-5 w-40 rounded bg-surface-subtle" />
              <div className="mt-3 h-4 w-64 rounded bg-surface-subtle" />
              <div className="mt-3 h-4 w-48 rounded bg-surface-subtle" />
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
            onClick={() => void loadBookings()}
            className="mt-3 inline-flex min-h-11 items-center justify-center rounded-xl bg-danger-solid px-4 py-2 text-sm font-semibold text-danger-ink hover:bg-danger-solid-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            Try again
          </button>
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center shadow-card">
          <h2 className="text-lg font-bold text-ink">No bookings yet</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Browse upcoming events and reserve seats to see your passes here.
          </p>
          <Link
            to="/events"
            className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-accent-ink hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            Browse upcoming events
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const categoryMeta = EVENT_CATEGORY_META[booking.event.category];
            const eventTimeMs = new Date(booking.event.dateTime).getTime();
            const eventHasStarted = !Number.isNaN(eventTimeMs) && eventTimeMs <= nowMs;
            const canCancel = booking.status === 'CONFIRMED' && !eventHasStarted;
            const isCancelling = cancellingId === booking.id;
            const isAnimating = animatingCard?.id === booking.id;
            const cardStyle: BinAnimationStyle | undefined =
              isAnimating && animatingCard
                ? {
                    '--tx': `${animatingCard.tx}px`,
                    '--ty': `${animatingCard.ty}px`,
                  }
                : undefined;

            return (
              <article
                key={booking.id}
                ref={(el) => {
                  if (el) {
                    cardRefs.current.set(booking.id, el);
                  } else {
                    cardRefs.current.delete(booking.id);
                  }
                }}
                style={cardStyle}
                onAnimationEnd={(e) => {
                  if (e.target === e.currentTarget && isAnimating) {
                    completeCancelAnimation(booking.id);
                  }
                }}
                className={`overflow-hidden rounded-2xl border border-border bg-surface shadow-card transition-all duration-200 motion-reduce:transition-none ${
                  isAnimating
                    ? 'booking-card-binning pointer-events-none relative z-20'
                    : 'relative z-10 hover:-translate-y-0.5 hover:shadow-card-hover motion-reduce:hover:translate-y-0'
                }`}
              >
                <div className="flex flex-col justify-between gap-4 p-5 md:flex-row md:items-center">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          booking.status === 'CONFIRMED'
                            ? 'border-success-border bg-success-surface text-success-surface-ink'
                            : 'border-border bg-surface-subtle text-ink-muted'
                        }`}
                      >
                        {booking.status}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${categoryMeta.badgeClass}`}
                      >
                        {categoryMeta.label}
                      </span>
                      <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                        {booking.event.code}
                      </span>
                    </div>

                    <h2 className="break-words text-lg font-bold text-ink">{booking.event.name}</h2>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted">
                      <span className="break-words font-medium text-ink">{booking.event.venue}</span>
                      <span className="tabular-nums">
                        Event: {formatLocalDateTime(booking.event.dateTime)}
                      </span>
                      <span className="tabular-nums text-ink-muted">
                        Booked: {formatLocalDateTime(booking.bookedAt)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-4 border-t border-dashed border-border pt-4 sm:flex-row sm:items-center sm:justify-between md:shrink-0 md:border-t-0 md:border-l md:pt-0 md:pl-6">
                    <div className="flex items-center justify-between gap-6 sm:justify-start">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                          Tickets
                        </p>
                        <p className="tabular-nums text-base font-bold text-ink">
                          {booking.tickets}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                          Total paid
                        </p>
                        <p className="tabular-nums text-base font-extrabold text-ink">
                          {formatPriceFromCents(booking.totalPrice)}
                        </p>
                      </div>
                    </div>

                    {canCancel && (
                      <button
                        type="button"
                        disabled={isCancelling || animatingCard !== null}
                        onClick={() => void handleCancel(booking)}
                        className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-danger-border bg-surface px-4 py-2 text-sm font-semibold text-danger transition-colors motion-reduce:transition-none hover:bg-danger-surface disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:w-auto"
                      >
                        {isCancelling ? 'Cancelling...' : 'Cancel booking'}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
