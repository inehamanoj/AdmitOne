import { useEffect, useRef, useState, type FormEvent } from 'react';
import { bookEvent } from '../api/bookings';
import { ApiError } from '../api/client';
import { useBookingSpark } from '../context/SparkContext';
import { useToast } from '../context/ToastContext';
import type { BookingItem, EventItem } from '../types/api';
import { formatLocalDateTime, formatPriceFromCents } from '../utils/format';

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onBooked: (booking: BookingItem, bookedEvent: EventItem) => void;
}

export function BookingModal({ event, onClose, onBooked }: BookingModalProps) {
  const { showToast } = useToast();
  const { triggerBookingSpark } = useBookingSpark();
  const submitButtonRef = useRef<HTMLButtonElement | null>(null);
  const [ticketsInput, setTicketsInput] = useState('1');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSubmitting, onClose]);

  const parseTicketCount = (raw: string): number | null => {
    const trimmed = raw.trim();
    if (!/^\d+$/.test(trimmed)) {
      return null;
    }
    const parsed = Number(trimmed);
    if (!Number.isSafeInteger(parsed) || parsed < 1) {
      return null;
    }
    return parsed;
  };

  const parsedPreview = parseTicketCount(ticketsInput);
  const previewTotalCents =
    parsedPreview !== null && parsedPreview <= event.seatsAvailable
      ? event.price * parsedPreview
      : null;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setValidationError(null);
    setServerError(null);

    const tickets = parseTicketCount(ticketsInput);
    if (tickets === null) {
      setValidationError('Enter a whole number of tickets (at least 1).');
      return;
    }

    if (tickets > event.seatsAvailable) {
      setValidationError(
        `Only ${event.seatsAvailable} ${event.seatsAvailable === 1 ? 'seat is' : 'seats are'} available.`,
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const booking = await bookEvent(event.id, tickets);
      const rect = submitButtonRef.current?.getBoundingClientRect();
      triggerBookingSpark(
        rect ? rect.left + rect.width / 2 : undefined,
        rect ? rect.top + rect.height / 2 : undefined,
      );
      showToast({ eventName: event.name, tickets });
      onBooked(booking, event);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else if (err instanceof Error) {
        setServerError(err.message);
      } else {
        setServerError('Booking could not be completed.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-backdrop p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
    >
      <div className="flex max-h-[calc(100dvh-2rem)] w-full flex-col overflow-hidden rounded-2xl border border-border bg-surface-raised shadow-card sm:max-w-md">
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-accent">
              {event.code}
            </p>
            <h2 id="booking-modal-title" className="mt-0.5 text-lg font-bold text-ink">
              Book Tickets
            </h2>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close booking modal"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-subtle hover:text-ink disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
          <div className="rounded-xl border border-border bg-surface-subtle p-3.5 text-sm">
            <p className="break-words font-bold text-ink">{event.name}</p>
            <p className="mt-1 break-words text-ink-muted">{event.venue}</p>
            <p className="mt-0.5 tabular-nums text-xs text-ink-muted">
              {formatLocalDateTime(event.dateTime)}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-border pt-2.5 text-xs">
              <span className="font-medium text-ink-muted">
                Price per ticket:{' '}
                <strong className="tabular-nums text-ink">
                  {formatPriceFromCents(event.price)}
                </strong>
              </span>
              <span className="tabular-nums font-semibold text-success">
                {event.seatsAvailable} seats left
              </span>
            </div>
          </div>

          {serverError && (
            <div
              role="alert"
              className="rounded-xl border border-danger-border bg-danger-surface px-3.5 py-2.5 text-sm font-medium text-danger-surface-ink"
            >
              {serverError}
            </div>
          )}

          <div>
            <label htmlFor="booking-tickets" className="block text-sm font-semibold text-ink">
              Number of tickets
            </label>
            <input
              id="booking-tickets"
              type="number"
              min={1}
              max={event.seatsAvailable}
              step={1}
              autoFocus
              value={ticketsInput}
              onChange={(e) => {
                setTicketsInput(e.target.value);
                setValidationError(null);
              }}
              aria-invalid={Boolean(validationError)}
              aria-describedby={validationError ? 'booking-tickets-error' : undefined}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-sm tabular-nums text-ink focus:border-accent focus:bg-surface-raised focus:outline-none focus:ring-2 focus:ring-focus-ring/20"
            />
            {validationError && (
              <p id="booking-tickets-error" className="mt-1.5 text-xs font-medium text-danger">
                {validationError}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl bg-surface-subtle px-4 py-3">
            <span className="text-sm font-semibold text-ink-muted">Estimated total</span>
            <span className="tabular-nums text-lg font-extrabold text-ink">
              {previewTotalCents !== null ? formatPriceFromCents(previewTotalCents) : '—'}
            </span>
          </div>

          <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:items-center sm:justify-end">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold text-ink-muted hover:border-ink hover:text-ink disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:w-auto"
            >
              Cancel
            </button>
            <button
              ref={submitButtonRef}
              type="submit"
              disabled={isSubmitting}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-accent-ink shadow-xs hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:w-auto"
            >
              {isSubmitting ? 'Confirming...' : 'Confirm booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
