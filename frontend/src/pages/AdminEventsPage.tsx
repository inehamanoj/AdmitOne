import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiError } from '../api/client';
import { addEventSeats, deleteEvent, listUpcomingEvents } from '../api/events';
import { EventFormModal } from '../components/EventFormModal';
import type { EventItem } from '../types/api';
import {
  EVENT_CATEGORY_META,
  formatLocalDateTime,
  formatPriceFromCents,
} from '../utils/format';

type ModalState =
  | { kind: 'closed' }
  | { kind: 'create' }
  | { kind: 'edit'; event: EventItem };

export function AdminEventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [modalState, setModalState] = useState<ModalState>({ kind: 'closed' });
  const [seatsInputs, setSeatsInputs] = useState<Record<string, string>>({});
  const [addingSeatsId, setAddingSeatsId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const loadEvents = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await listUpcomingEvents();
      setEvents(data);
    } catch (err: unknown) {
      setErrorMessage(err instanceof ApiError ? err.message : 'Could not load events.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    listUpcomingEvents(controller.signal)
      .then((data) => {
        setEvents(data);
        setErrorMessage(null);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        setErrorMessage(err instanceof ApiError ? err.message : 'Could not load events.');
        setIsLoading(false);
      });
    return () => controller.abort();
  }, []);

  const handleSaved = (saved: EventItem, mode: 'create' | 'edit') => {
    setModalState({ kind: 'closed' });
    setEvents((prev) => {
      const updated =
        mode === 'create'
          ? [...prev, saved]
          : prev.map((item) => (item.id === saved.id ? saved : item));
      return updated.sort(
        (a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime(),
      );
    });
    setFeedback({
      type: 'success',
      message:
        mode === 'create'
          ? `Created event "${saved.name}" (${saved.code}).`
          : `Updated event "${saved.name}" (${saved.code}).`,
    });
  };

  const handleAddSeats = async (e: FormEvent<HTMLFormElement>, eventItem: EventItem) => {
    e.preventDefault();
    setFeedback(null);

    const raw = (seatsInputs[eventItem.id] ?? '').trim();
    const seats = Number(raw);
    if (!/^\d+$/.test(raw) || !Number.isSafeInteger(seats) || seats < 1) {
      setFeedback({
        type: 'error',
        message: `Enter a whole number of seats (at least 1) to add to ${eventItem.name}.`,
      });
      return;
    }

    setAddingSeatsId(eventItem.id);
    try {
      const updated = await addEventSeats(eventItem.id, seats);
      setEvents((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setSeatsInputs((prev) => ({ ...prev, [eventItem.id]: '' }));
      setFeedback({
        type: 'success',
        message: `Added ${seats} ${seats === 1 ? 'seat' : 'seats'} to ${updated.name}. Total available: ${updated.seatsAvailable}.`,
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Could not add seats.',
      });
    } finally {
      setAddingSeatsId(null);
    }
  };

  const handleDelete = async (eventItem: EventItem) => {
    setFeedback(null);
    setDeletingId(eventItem.id);
    try {
      await deleteEvent(eventItem.id);
      setEvents((prev) => prev.filter((item) => item.id !== eventItem.id));
      setConfirmDeleteId(null);
      setFeedback({
        type: 'success',
        message: `Deleted event "${eventItem.name}" (${eventItem.code}).`,
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Could not delete event.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
            Admin Console
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-ink">
            Manage Events
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setFeedback(null);
            setModalState({ kind: 'create' });
          }}
          className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-ink shadow-xs transition-colors motion-reduce:transition-none hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:w-auto"
        >
          + Create event
        </button>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex flex-col gap-2 rounded-2xl border px-4 py-3 text-sm font-medium sm:flex-row sm:items-center sm:justify-between ${
            feedback.type === 'success'
              ? 'border-success-border bg-success-surface text-success-surface-ink'
              : 'border-danger-border bg-danger-surface text-danger-surface-ink'
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="inline-flex min-h-11 shrink-0 items-center self-start text-xs font-semibold underline sm:self-auto"
          >
            Dismiss
          </button>
        </div>
      )}

      {isLoading ? (
        <div aria-busy="true" aria-label="Loading admin events" className="space-y-4">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-32 animate-pulse rounded-2xl border border-border bg-surface p-5"
            >
              <div className="h-5 w-48 rounded bg-surface-subtle" />
              <div className="mt-3 h-4 w-72 rounded bg-surface-subtle" />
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
            onClick={() => void loadEvents()}
            className="mt-3 inline-flex min-h-11 items-center justify-center rounded-xl bg-danger-solid px-4 py-2 text-sm font-semibold text-danger-ink hover:bg-danger-solid-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            Try again
          </button>
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center shadow-card">
          <h2 className="text-lg font-bold text-ink">No upcoming events</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Create your first upcoming event to open ticket sales.
          </p>
          <button
            type="button"
            onClick={() => setModalState({ kind: 'create' })}
            className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-accent-ink hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            Create event
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {events.map((eventItem) => {
            const categoryMeta = EVENT_CATEGORY_META[eventItem.category];
            const isAdding = addingSeatsId === eventItem.id;
            const isDeleting = deletingId === eventItem.id;
            const isConfirmingDelete = confirmDeleteId === eventItem.id;

            return (
              <article
                key={eventItem.id}
                className="relative z-10 rounded-2xl border border-border bg-surface p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${categoryMeta.badgeClass}`}
                      >
                        {categoryMeta.label}
                      </span>
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        {eventItem.code}
                      </span>
                    </div>
                    <h2 className="break-words text-lg font-bold text-ink">{eventItem.name}</h2>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted">
                      <span className="break-words font-medium text-ink">{eventItem.venue}</span>
                      <span className="tabular-nums">
                        {formatLocalDateTime(eventItem.dateTime)}
                      </span>
                      <span className="tabular-nums font-semibold text-ink">
                        {formatPriceFromCents(eventItem.price)}
                      </span>
                      <span className="tabular-nums font-semibold text-success">
                        {eventItem.seatsAvailable} seats available
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 border-t border-dashed border-border pt-4 sm:flex-row sm:flex-wrap sm:items-center lg:shrink-0 lg:border-t-0 lg:pt-0">
                    <form
                      onSubmit={(e) => void handleAddSeats(e, eventItem)}
                      className="flex flex-col gap-2 sm:flex-row sm:items-center"
                    >
                      <label htmlFor={`add-seats-${eventItem.id}`} className="sr-only">
                        Seats to add for {eventItem.name}
                      </label>
                      <input
                        id={`add-seats-${eventItem.id}`}
                        type="number"
                        min={1}
                        step={1}
                        placeholder="+ Seats"
                        value={seatsInputs[eventItem.id] ?? ''}
                        onChange={(e) =>
                          setSeatsInputs((prev) => ({
                            ...prev,
                            [eventItem.id]: e.target.value,
                          }))
                        }
                        className="min-h-11 w-full rounded-xl border border-border bg-surface-subtle px-3 py-2 text-sm tabular-nums text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface-raised focus:outline-none focus:ring-2 focus:ring-focus-ring/20 sm:w-24"
                      />
                      <button
                        type="submit"
                        disabled={isAdding}
                        className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-border bg-surface-subtle px-3 py-2 text-sm font-semibold text-ink hover:border-ink hover:bg-surface-raised disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:w-auto"
                      >
                        {isAdding ? 'Adding...' : 'Add seats'}
                      </button>
                    </form>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setFeedback(null);
                          setModalState({ kind: 'edit', event: eventItem });
                        }}
                        className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-semibold text-ink hover:border-ink hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:flex-initial"
                      >
                        Edit
                      </button>

                      {isConfirmingDelete ? (
                        <div className="flex flex-1 items-center gap-2 sm:flex-initial">
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => void handleDelete(eventItem)}
                            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-danger-solid px-3 py-2 text-sm font-semibold text-danger-ink hover:bg-danger-solid-hover disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:flex-initial"
                          >
                            {isDeleting ? 'Deleting...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteId(null)}
                            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-border bg-surface px-2.5 py-2 text-xs font-semibold text-ink-muted hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:flex-initial"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(eventItem.id)}
                          className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-danger-border bg-surface px-3.5 py-2 text-sm font-semibold text-danger hover:bg-danger-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:flex-initial"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {modalState.kind !== 'closed' && (
        <EventFormModal
          mode={modalState.kind}
          initialEvent={modalState.kind === 'edit' ? modalState.event : undefined}
          onClose={() => setModalState({ kind: 'closed' })}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}
