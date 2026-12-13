import { useEffect, useState, type FormEvent } from 'react';
import { ApiError } from '../api/client';
import { createEvent, updateEvent } from '../api/events';
import type { CreateEventPayload, EventCategoryInput, EventItem } from '../types/api';
import {
  categoryToInput,
  EVENT_CATEGORY_OPTIONS,
  toLocalDateTimeInputValue,
} from '../utils/format';

interface EventFormModalProps {
  mode: 'create' | 'edit';
  initialEvent?: EventItem;
  onClose: () => void;
  onSaved: (saved: EventItem, mode: 'create' | 'edit') => void;
}

interface EventFormFields {
  code: string;
  name: string;
  venue: string;
  category: EventCategoryInput;
  dateTimeLocal: string;
  priceDollars: string;
  seatsAvailable: string;
}

type EventFormErrors = Partial<Record<keyof EventFormFields, string>>;

function buildInitialFields(initialEvent?: EventItem): EventFormFields {
  if (!initialEvent) {
    return {
      code: '',
      name: '',
      venue: '',
      category: 'concert',
      dateTimeLocal: '',
      priceDollars: '',
      seatsAvailable: '100',
    };
  }

  return {
    code: initialEvent.code,
    name: initialEvent.name,
    venue: initialEvent.venue,
    category: categoryToInput(initialEvent.category),
    dateTimeLocal: toLocalDateTimeInputValue(initialEvent.dateTime),
    priceDollars: (initialEvent.price / 100).toFixed(2),
    seatsAvailable: String(initialEvent.seatsAvailable),
  };
}

export function EventFormModal({ mode, initialEvent, onClose, onSaved }: EventFormModalProps) {
  const [fields, setFields] = useState<EventFormFields>(() => buildInitialFields(initialEvent));
  const [fieldErrors, setFieldErrors] = useState<EventFormErrors>({});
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

  const validateAndBuildPayload = (): CreateEventPayload | null => {
    const errors: EventFormErrors = {};

    const code = fields.code.trim();
    const name = fields.name.trim();
    const venue = fields.venue.trim();

    if (!code) errors.code = 'Event code is required.';
    if (!name) errors.name = 'Event name is required.';
    if (!venue) errors.venue = 'Venue is required.';

    const parsedDate = new Date(fields.dateTimeLocal);
    if (!fields.dateTimeLocal || Number.isNaN(parsedDate.getTime())) {
      errors.dateTimeLocal = 'Valid date and time are required.';
    }

    const priceRaw = fields.priceDollars.trim();
    const parsedPrice = Number(priceRaw);
    if (!priceRaw || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
      errors.priceDollars = 'Price must be 0 or greater.';
    }

    const seatsRaw = fields.seatsAvailable.trim();
    const parsedSeats = Number(seatsRaw);
    if (
      !/^\d+$/.test(seatsRaw) ||
      !Number.isSafeInteger(parsedSeats) ||
      parsedSeats < 0
    ) {
      errors.seatsAvailable = 'Seats must be a non-negative whole number.';
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return null;
    }

    return {
      code,
      name,
      venue,
      category: fields.category,
      dateTime: parsedDate.toISOString(),
      price: Math.round(parsedPrice * 100),
      seatsAvailable: parsedSeats,
    };
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setServerError(null);

    const payload = validateAndBuildPayload();
    if (!payload) {
      return;
    }

    setIsSubmitting(true);
    try {
      const saved =
        mode === 'create'
          ? await createEvent(payload)
          : await updateEvent(initialEvent?.id ?? '', payload);
      onSaved(saved, mode);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else if (err instanceof Error) {
        setServerError(err.message);
      } else {
        setServerError('Failed to save event.');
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
      aria-labelledby="event-form-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
    >
      <div className="flex max-h-[calc(100dvh-2rem)] w-full flex-col overflow-hidden rounded-2xl border border-border bg-surface-raised shadow-card sm:max-w-lg">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-accent">
              Admin Box Office
            </p>
            <h2 id="event-form-modal-title" className="text-lg font-bold text-ink">
              {mode === 'create' ? 'Create Event' : 'Edit Event'}
            </h2>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close event form"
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
          {serverError && (
            <div
              role="alert"
              className="rounded-xl border border-danger-border bg-danger-surface px-3.5 py-2.5 text-sm font-medium text-danger-surface-ink"
            >
              {serverError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="event-code" className="block text-sm font-semibold text-ink">
                Event code
              </label>
              <input
                id="event-code"
                type="text"
                value={fields.code}
                onChange={(e) => setFields((prev) => ({ ...prev, code: e.target.value }))}
                placeholder="EVT-CONCERT-002"
                className="mt-1 min-h-11 w-full rounded-xl border border-border bg-surface-subtle px-3 py-2 font-mono text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface-raised focus:outline-none focus:ring-2 focus:ring-focus-ring/20"
              />
              {fieldErrors.code && (
                <p className="mt-1 text-xs font-medium text-danger">{fieldErrors.code}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="event-category"
                className="block text-sm font-semibold text-ink"
              >
                Category
              </label>
              <select
                id="event-category"
                value={fields.category}
                onChange={(e) =>
                  setFields((prev) => ({
                    ...prev,
                    category: e.target.value as EventCategoryInput,
                  }))
                }
                className="mt-1 min-h-11 w-full rounded-xl border border-border bg-surface-subtle px-3 py-2 text-sm text-ink focus:border-accent focus:bg-surface-raised focus:outline-none focus:ring-2 focus:ring-focus-ring/20"
              >
                {EVENT_CATEGORY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="event-name" className="block text-sm font-semibold text-ink">
              Event name
            </label>
            <input
              id="event-name"
              type="text"
              value={fields.name}
              onChange={(e) => setFields((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="Summer Jazz Festival"
              className="mt-1 min-h-11 w-full rounded-xl border border-border bg-surface-subtle px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface-raised focus:outline-none focus:ring-2 focus:ring-focus-ring/20"
            />
            {fieldErrors.name && (
              <p className="mt-1 text-xs font-medium text-danger">{fieldErrors.name}</p>
            )}
          </div>

          <div>
            <label htmlFor="event-venue" className="block text-sm font-semibold text-ink">
              Venue
            </label>
            <input
              id="event-venue"
              type="text"
              value={fields.venue}
              onChange={(e) => setFields((prev) => ({ ...prev, venue: e.target.value }))}
              placeholder="Grand Philharmonic Hall"
              className="mt-1 min-h-11 w-full rounded-xl border border-border bg-surface-subtle px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface-raised focus:outline-none focus:ring-2 focus:ring-focus-ring/20"
            />
            {fieldErrors.venue && (
              <p className="mt-1 text-xs font-medium text-danger">{fieldErrors.venue}</p>
            )}
          </div>

          <div>
            <label htmlFor="event-datetime" className="block text-sm font-semibold text-ink">
              Date &amp; time (local)
            </label>
            <input
              id="event-datetime"
              type="datetime-local"
              value={fields.dateTimeLocal}
              onChange={(e) => setFields((prev) => ({ ...prev, dateTimeLocal: e.target.value }))}
              className="mt-1 min-h-11 w-full rounded-xl border border-border bg-surface-subtle px-3 py-2 text-sm text-ink focus:border-accent focus:bg-surface-raised focus:outline-none focus:ring-2 focus:ring-focus-ring/20"
            />
            {fieldErrors.dateTimeLocal && (
              <p className="mt-1 text-xs font-medium text-danger">{fieldErrors.dateTimeLocal}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="event-price" className="block text-sm font-semibold text-ink">
                Price (USD)
              </label>
              <input
                id="event-price"
                type="number"
                min="0"
                step="0.01"
                value={fields.priceDollars}
                onChange={(e) => setFields((prev) => ({ ...prev, priceDollars: e.target.value }))}
                placeholder="49.99"
                className="mt-1 min-h-11 w-full rounded-xl border border-border bg-surface-subtle px-3 py-2 text-sm tabular-nums text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface-raised focus:outline-none focus:ring-2 focus:ring-focus-ring/20"
              />
              {fieldErrors.priceDollars && (
                <p className="mt-1 text-xs font-medium text-danger">{fieldErrors.priceDollars}</p>
              )}
            </div>

            <div>
              <label htmlFor="event-seats" className="block text-sm font-semibold text-ink">
                Seats available
              </label>
              <input
                id="event-seats"
                type="number"
                min="0"
                step="1"
                value={fields.seatsAvailable}
                onChange={(e) => setFields((prev) => ({ ...prev, seatsAvailable: e.target.value }))}
                className="mt-1 min-h-11 w-full rounded-xl border border-border bg-surface-subtle px-3 py-2 text-sm tabular-nums text-ink focus:border-accent focus:bg-surface-raised focus:outline-none focus:ring-2 focus:ring-focus-ring/20"
              />
              {fieldErrors.seatsAvailable && (
                <p className="mt-1 text-xs font-medium text-danger">
                  {fieldErrors.seatsAvailable}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2.5 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-end">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold text-ink-muted hover:border-ink hover:text-ink disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:w-auto"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-accent-ink shadow-xs hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:w-auto"
            >
              {isSubmitting
                ? 'Saving...'
                : mode === 'create'
                  ? 'Create event'
                  : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
