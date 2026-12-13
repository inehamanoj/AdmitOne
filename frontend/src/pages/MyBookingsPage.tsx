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
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D94E28]">
            Your Passes
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#141413]">
            My Bookings
          </h1>
        </div>
        {!isLoading && !errorMessage && (
          <div className="flex items-center gap-3">
            <p className="tabular-nums text-sm font-medium text-[#57534E]">
              {bookings.length} {bookings.length === 1 ? 'booking' : 'bookings'}
            </p>
            <div
              ref={binRef}
              aria-hidden="true"
              className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
                isBinLidOpen
                  ? 'border-red-300 bg-red-50 text-red-700'
                  : 'border-[#DDD7CC] bg-white text-[#57534E]'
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
          className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-medium ${
            actionFeedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          <span>{actionFeedback.message}</span>
          <button
            type="button"
            onClick={() => setActionFeedback(null)}
            className="text-xs font-semibold underline"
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
              className="h-36 animate-pulse rounded-2xl border border-[#DDD7CC] bg-white p-5"
            >
              <div className="h-5 w-40 rounded bg-[#EFECE4]" />
              <div className="mt-3 h-4 w-64 rounded bg-[#EFECE4]" />
              <div className="mt-3 h-4 w-48 rounded bg-[#EFECE4]" />
            </div>
          ))}
        </div>
      ) : errorMessage ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center"
        >
          <p className="text-sm font-semibold text-red-900">{errorMessage}</p>
          <button
            type="button"
            onClick={() => void loadBookings()}
            className="mt-3 rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
          >
            Try again
          </button>
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#CBC3B4] bg-white p-10 text-center">
          <h2 className="text-lg font-bold text-[#141413]">No bookings yet</h2>
          <p className="mt-1 text-sm text-[#57534E]">
            Browse upcoming events and reserve seats to see your passes here.
          </p>
          <Link
            to="/events"
            className="mt-4 inline-flex rounded-xl bg-[#D94E28] px-4 py-2 text-sm font-semibold text-white hover:bg-[#BE3F1D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28]"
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
                className={`overflow-hidden rounded-2xl border border-[#DDD7CC] bg-white shadow-xs ${
                  isAnimating ? 'booking-card-binning pointer-events-none relative z-20' : ''
                }`}
              >
                <div className="flex flex-col justify-between gap-4 p-5 md:flex-row md:items-center">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          booking.status === 'CONFIRMED'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-[#DDD7CC] bg-[#EFECE4] text-[#57534E]'
                        }`}
                      >
                        {booking.status}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${categoryMeta.badgeClass}`}
                      >
                        {categoryMeta.label}
                      </span>
                      <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#78716C]">
                        {booking.event.code}
                      </span>
                    </div>

                    <h2 className="text-lg font-bold text-[#141413]">{booking.event.name}</h2>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#57534E]">
                      <span className="font-medium text-[#292524]">{booking.event.venue}</span>
                      <span className="tabular-nums">
                        Event: {formatLocalDateTime(booking.event.dateTime)}
                      </span>
                      <span className="tabular-nums text-[#78716C]">
                        Booked: {formatLocalDateTime(booking.bookedAt)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-row items-center justify-between gap-5 border-t border-dashed border-[#DDD7CC] pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-6">
                    <div className="flex items-center gap-6">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                          Tickets
                        </p>
                        <p className="tabular-nums text-base font-bold text-[#141413]">
                          {booking.tickets}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                          Total paid
                        </p>
                        <p className="tabular-nums text-base font-extrabold text-[#141413]">
                          {formatPriceFromCents(booking.totalPrice)}
                        </p>
                      </div>
                    </div>

                    {canCancel && (
                      <button
                        type="button"
                        disabled={isCancelling || animatingCard !== null}
                        onClick={() => void handleCancel(booking)}
                        className="rounded-xl border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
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
