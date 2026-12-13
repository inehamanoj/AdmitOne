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
  const categoryMeta = EVENT_CATEGORY_META[event.category];
  const eventTimeMs = new Date(event.dateTime).getTime();
  const hasStarted = !Number.isNaN(eventTimeMs) && eventTimeMs <= nowMs;
  const isSoldOut = event.seatsAvailable <= 0;
  const isLowSeats = event.seatsAvailable > 0 && event.seatsAvailable <= 10;

  const isBookingDisabled = hasStarted || isSoldOut;
  const disabledReason = hasStarted ? 'Event started' : isSoldOut ? 'Sold out' : null;

  const cardBody = (
    <>
      <div className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${categoryMeta.badgeClass}`}
          >
            {categoryMeta.label}
          </span>
          <span className="rounded border border-dashed border-[#CFC8B9] bg-[#FAF8F4] px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#57534E] tabular-nums">
            {event.code}
          </span>
        </div>

        <h2 className="mt-3 text-lg font-bold leading-snug tracking-tight text-[#141413]">
          {event.name}
        </h2>

        <dl className="mt-4 space-y-2 text-sm text-[#57534E]">
          <div className="flex items-start gap-2">
            <dt className="sr-only">Venue</dt>
            <svg
              className="mt-0.5 h-4 w-4 shrink-0 text-[#8C8479]"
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
            <dd className="font-medium text-[#292524]">{event.venue}</dd>
          </div>

          <div className="flex items-start gap-2">
            <dt className="sr-only">Date and time</dt>
            <svg
              className="mt-0.5 h-4 w-4 shrink-0 text-[#8C8479]"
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
              <span className="mx-1.5 text-[#A8A29E]">&bull;</span>
              <span>{formatLocalTime(event.dateTime)}</span>
            </dd>
          </div>
        </dl>
      </div>

      {/* Perforated ticket-stub divider */}
      <div className="ticket-stub-divider relative space-y-3.5 border-t-2 border-dashed border-[#CFC8B9] bg-[#FAF8F4] px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#57534E]">
              Admission
            </p>
            <p className="tabular-nums text-lg font-extrabold text-[#141413]">
              {formatPriceFromCents(event.price)}
            </p>
          </div>

          <div className="text-right">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#57534E]">
              Availability
            </p>
            {isSoldOut ? (
              <span className="inline-flex items-center rounded-md bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700 ring-1 ring-red-200">
                Sold out
              </span>
            ) : (
              <p
                className={`tabular-nums text-sm font-semibold ${
                  isLowSeats ? 'text-[#B45309]' : 'text-[#166534]'
                }`}
              >
                {event.seatsAvailable} {event.seatsAvailable === 1 ? 'seat' : 'seats'} left
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          disabled={isBookingDisabled}
          onClick={() => onBook(event)}
          className="w-full rounded-xl bg-[#D94E28] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#BE3F1D] disabled:cursor-not-allowed disabled:bg-[#E7E2D8] disabled:text-[#78716C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28]"
        >
          {disabledReason ?? 'Book tickets'}
        </button>
      </div>
    </>
  );

  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[#DDD7CC] bg-white shadow-xs transition-all hover:border-[#B9B0A0] hover:shadow-md">
      <OptionalEffectBoundary
        fallback={<div className="flex flex-1 flex-col justify-between">{cardBody}</div>}
      >
        <SpotlightCard
          theme="light"
          spotlightColor="#D94E28"
          intensity={0.24}
          borderGlow={0.85}
          spotlightSize={240}
          flare={false}
          className="flex flex-1 flex-col justify-between rounded-2xl"
        >
          {cardBody}
        </SpotlightCard>
      </OptionalEffectBoundary>
    </article>
  );
}
