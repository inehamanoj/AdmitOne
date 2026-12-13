import { useTheme } from '../context/ThemeContext';
import type { EventItem } from '../types/api';
import {
  EVENT_CATEGORY_META,
  formatLocalDate,
  formatLocalTime,
  formatPriceFromCents,
} from '../utils/format';
import { OptionalEffectBoundary } from './reactbits/OptionalEffectBoundary';
import SpotlightCard from './reactbits/SpotlightCard';

interface EventCardProps {
  event: EventItem;
  nowMs: number;
  onBook: (event: EventItem) => void;
}

export function EventCard({ event, nowMs, onBook }: EventCardProps) {
  const { theme } = useTheme();
  const categoryMeta = EVENT_CATEGORY_META[event.category];
  const eventTimeMs = new Date(event.dateTime).getTime();
  const hasStarted = !Number.isNaN(eventTimeMs) && eventTimeMs <= nowMs;
  const isSoldOut = event.seatsAvailable <= 0;
  const isBookingDisabled = hasStarted || isSoldOut;
  const disabledReason = hasStarted ? 'Event started' : isSoldOut ? 'Sold out' : null;
  const normalizedCategory = event.category.toUpperCase();
  const categoryDotClass =
    normalizedCategory === 'THEATRE'
      ? 'bg-accent'
      : normalizedCategory === 'CONCERT'
        ? 'bg-highlight'
        : 'bg-ink-muted';

  const cardBody = (
    <>
      <div className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.08em] text-ink-muted">
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${categoryDotClass}`}
              aria-hidden="true"
            />
            {categoryMeta.label}
          </span>
          <span className="font-mono text-[11px] text-ink-muted tabular-nums">
            {event.code}
          </span>
        </div>

        <h2 className="mt-3 line-clamp-2 min-h-[2.6em] break-words text-[20px] font-semibold leading-[1.3] tracking-[-0.01em] text-ink">
          {event.name}
        </h2>

        <dl className="mt-4 space-y-2 text-sm text-ink-muted">
          <div className="flex items-start gap-2">
            <dt className="sr-only">Venue</dt>
            <svg
              className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 21s-6-5.33-6-10a6 6 0 1112 0c0 4.67-6 10-6 10z"
              />
              <circle cx="12" cy="11" r="2.2" />
            </svg>
            <dd className="min-w-0 break-words font-medium text-ink">{event.venue}</dd>
          </div>

          <div className="flex items-start gap-2">
            <dt className="sr-only">Date and time</dt>
            <svg
              className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              aria-hidden="true"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <path strokeLinecap="round" d="M16 2v4M8 2v4M3 10h18" />
            </svg>
            <dd className="tabular-nums">
              <span>{formatLocalDate(event.dateTime)}</span>
              <span className="mx-1.5 text-ink-muted">&bull;</span>
              <span>{formatLocalTime(event.dateTime)}</span>
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-auto space-y-3.5 border-t-2 border-dashed border-border px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Admission
            </p>
            <p className="tabular-nums text-lg font-extrabold text-ink">
              {formatPriceFromCents(event.price)}
            </p>
          </div>

          <div className="text-right">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Availability
            </p>
            {isSoldOut ? (
              <p className="text-sm font-semibold text-danger">Sold out</p>
            ) : (
              <p className="tabular-nums text-sm font-semibold text-success">
                {event.seatsAvailable} {event.seatsAvailable === 1 ? 'seat' : 'seats'} left
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          disabled={isBookingDisabled}
          onClick={() => onBook(event)}
          className="inline-flex h-11 w-full items-center justify-center rounded-[4px] bg-accent px-4 text-sm font-semibold text-accent-ink transition-colors motion-reduce:transition-none hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-ink-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {disabledReason ?? 'Book tickets'}
        </button>
      </div>
    </>
  );

  return (
    <article className="group relative z-10 flex min-h-[320px] flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <OptionalEffectBoundary
        fallback={<div className="flex flex-1 flex-col">{cardBody}</div>}
      >
        <SpotlightCard
          theme={theme}
          spotlightColor="var(--accent)"
          intensity={0.24}
          borderGlow={0.85}
          spotlightSize={240}
          flare={false}
          className="flex flex-1 flex-col rounded-2xl"
        >
          {cardBody}
        </SpotlightCard>
      </OptionalEffectBoundary>
    </article>
  );
}
