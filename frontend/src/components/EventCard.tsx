import type { EventCategory, EventItem } from '../types/api';
import {
  EVENT_CATEGORY_META,
  formatLocalDate,
  formatLocalTime,
  formatPriceFromCents,
} from '../utils/format';
import './EventCard.css';

interface EventCardProps {
  event: EventItem;
  nowMs: number;
  onBook: (event: EventItem) => void;
}

const CATEGORY_ACCENT_CLASS: Record<EventCategory, string> = {
  THEATRE: 'border-accent text-accent',
  CONCERT: 'border-highlight text-highlight',
  CONFERENCE: 'border-ink-muted text-ink-muted',
  SPORTS: 'border-ink-muted text-ink-muted',
};

export function EventCard({ event, nowMs, onBook }: EventCardProps) {
  const categoryMeta = EVENT_CATEGORY_META[event.category];
  const eventTimeMs = new Date(event.dateTime).getTime();
  const hasStarted = !Number.isNaN(eventTimeMs) && eventTimeMs <= nowMs;
  const isSoldOut = event.seatsAvailable <= 0;

  const isBookingDisabled = hasStarted || isSoldOut;
  const disabledReason = hasStarted ? 'Event started' : isSoldOut ? 'Sold out' : null;

  return (
    <article className="ticket-card">
      <div className="ticket-card__info">
        <div className="flex items-center justify-between gap-3">
          <span
            className={`inline-flex items-center border-l-2 pl-2 text-[11px] font-semibold uppercase leading-none tracking-[0.12em] ${CATEGORY_ACCENT_CLASS[event.category]}`}
          >
            {categoryMeta.label}
          </span>
          <span className="shrink-0 rounded-[2px] border border-border bg-surface-subtle px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-ink-muted tabular-nums">
            {event.code}
          </span>
        </div>

        <h2
          className="mt-3 line-clamp-2 text-[1.375rem] font-extrabold leading-snug tracking-tight text-ink"
          title={event.name}
        >
          {event.name}
        </h2>

        <dl className="mt-3.5 flex flex-col gap-2 text-sm text-ink-muted">
          <div className="flex items-center gap-2">
            <dt className="sr-only">Venue</dt>
            <svg
              className="h-4 w-4 shrink-0 text-ink-muted"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 21s-6-5.33-6-10a6 6 0 1112 0c0 4.67-6 10-6 10z"
              />
              <circle cx="12" cy="11" r="2.2" />
            </svg>
            <dd className="min-w-0 truncate font-medium text-ink" title={event.venue}>
              {event.venue}
            </dd>
          </div>

          <div className="flex items-center gap-2">
            <dt className="sr-only">Date and time</dt>
            <svg
              className="h-4 w-4 shrink-0 text-ink-muted"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              aria-hidden="true"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <path strokeLinecap="round" d="M16 2v4M8 2v4M3 10h18" />
            </svg>
            <dd className="min-w-0 truncate tabular-nums">
              <span>{formatLocalDate(event.dateTime)}</span>
              <span className="mx-1.5 text-ink-muted">&bull;</span>
              <span>{formatLocalTime(event.dateTime)}</span>
            </dd>
          </div>
        </dl>
      </div>

      <div className="ticket-card__perforation" aria-hidden="true" />

      <div className="ticket-card__admission">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
              Admission
            </p>
            <p className="mt-0.5 text-xl font-bold leading-none text-ink tabular-nums">
              {formatPriceFromCents(event.price)}
            </p>
          </div>

          <div className="text-right">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
              Availability
            </p>
            <div className="mt-1 flex min-h-5 items-center justify-end">
              {isSoldOut ? (
                <span className="inline-flex items-center rounded-[2px] border border-danger-border px-2 py-px text-xs font-semibold leading-4 text-danger">
                  Sold out
                </span>
              ) : (
                <p className="text-sm font-semibold leading-5 text-success tabular-nums">
                  {event.seatsAvailable} {event.seatsAvailable === 1 ? 'seat' : 'seats'} left
                </p>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={isBookingDisabled}
          onClick={() => onBook(event)}
          className="ticket-card__book-btn"
        >
          {disabledReason ?? 'Book tickets'}
        </button>
      </div>
    </article>
  );
}
