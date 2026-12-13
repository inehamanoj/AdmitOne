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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#DDD7CC] bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-[#EFECE4] px-6 py-4">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#D94E28]">
              {event.code}
            </p>
            <h2 id="booking-modal-title" className="mt-0.5 text-lg font-bold text-[#141413]">
              Book Tickets
            </h2>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close booking modal"
            className="rounded-lg p-1.5 text-[#78716C] hover:bg-[#EFECE4] hover:text-[#141413] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28]"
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

        <form onSubmit={handleSubmit} noValidate className="space-y-4 p-6">
          <div className="rounded-xl border border-[#EFECE4] bg-[#FAF8F4] p-3.5 text-sm">
            <p className="font-bold text-[#141413]">{event.name}</p>
            <p className="mt-1 text-[#57534E]">{event.venue}</p>
            <p className="mt-0.5 tabular-nums text-xs text-[#78716C]">
              {formatLocalDateTime(event.dateTime)}
            </p>
            <div className="mt-2.5 flex items-center justify-between border-t border-dashed border-[#DDD7CC] pt-2.5 text-xs">
              <span className="font-medium text-[#57534E]">
                Price per ticket:{' '}
                <strong className="tabular-nums text-[#141413]">
                  {formatPriceFromCents(event.price)}
                </strong>
              </span>
              <span className="tabular-nums font-semibold text-[#166534]">
                {event.seatsAvailable} seats left
              </span>
            </div>
          </div>

          {serverError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800"
            >
              {serverError}
            </div>
          )}

          <div>
            <label htmlFor="booking-tickets" className="block text-sm font-semibold text-[#141413]">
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
              className="mt-1.5 w-full rounded-xl border border-[#DDD7CC] bg-[#FAF8F4] px-3.5 py-2.5 text-sm tabular-nums text-[#141413] focus:border-[#D94E28] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D94E28]/20"
            />
            {validationError && (
              <p id="booking-tickets-error" className="mt-1.5 text-xs font-medium text-red-700">
                {validationError}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between rounded-xl bg-[#EFECE4]/70 px-4 py-3">
            <span className="text-sm font-semibold text-[#57534E]">Estimated total</span>
            <span className="tabular-nums text-lg font-extrabold text-[#141413]">
              {previewTotalCents !== null ? formatPriceFromCents(previewTotalCents) : '—'}
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-xl border border-[#DDD7CC] bg-white px-4 py-2 text-sm font-semibold text-[#57534E] hover:border-[#141413] hover:text-[#141413] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28]"
            >
              Cancel
            </button>
            <button
              ref={submitButtonRef}
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-[#D94E28] px-5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#BE3F1D] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28]"
            >
              {isSubmitting ? 'Confirming...' : 'Confirm booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
