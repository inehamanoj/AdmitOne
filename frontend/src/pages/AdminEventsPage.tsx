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
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D94E28]">
            Admin Console
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#141413]">
            Manage Events
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setFeedback(null);
            setModalState({ kind: 'create' });
          }}
          className="inline-flex items-center justify-center rounded-xl bg-[#D94E28] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#BE3F1D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28]"
        >
          + Create event
        </button>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold underline"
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
              className="h-32 animate-pulse rounded-2xl border border-[#DDD7CC] bg-white p-5"
            >
              <div className="h-5 w-48 rounded bg-[#EFECE4]" />
              <div className="mt-3 h-4 w-72 rounded bg-[#EFECE4]" />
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
            onClick={() => void loadEvents()}
            className="mt-3 rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
          >
            Try again
          </button>
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#CBC3B4] bg-white p-10 text-center">
          <h2 className="text-lg font-bold text-[#141413]">No upcoming events</h2>
          <p className="mt-1 text-sm text-[#57534E]">
            Create your first upcoming event to open ticket sales.
          </p>
          <button
            type="button"
            onClick={() => setModalState({ kind: 'create' })}
            className="mt-4 rounded-xl bg-[#D94E28] px-4 py-2 text-sm font-semibold text-white hover:bg-[#BE3F1D]"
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
                className="rounded-2xl border border-[#DDD7CC] bg-white p-5 shadow-xs"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${categoryMeta.badgeClass}`}
                      >
                        {categoryMeta.label}
                      </span>
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                        {eventItem.code}
                      </span>
                    </div>
                    <h2 className="text-lg font-bold text-[#141413]">{eventItem.name}</h2>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#57534E]">
                      <span className="font-medium text-[#292524]">{eventItem.venue}</span>
                      <span className="tabular-nums">
                        {formatLocalDateTime(eventItem.dateTime)}
                      </span>
                      <span className="tabular-nums font-semibold text-[#141413]">
                        {formatPriceFromCents(eventItem.price)}
                      </span>
                      <span className="tabular-nums font-semibold text-[#166534]">
                        {eventItem.seatsAvailable} seats available
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 border-t border-dashed border-[#DDD7CC] pt-4 sm:flex-row sm:flex-wrap sm:items-center lg:border-t-0 lg:pt-0">
                    <form
                      onSubmit={(e) => void handleAddSeats(e, eventItem)}
                      className="flex items-center gap-2"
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
                        className="w-24 rounded-xl border border-[#DDD7CC] bg-[#FAF8F4] px-3 py-1.5 text-sm tabular-nums text-[#141413] focus:border-[#D94E28] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D94E28]/20"
                      />
                      <button
                        type="submit"
                        disabled={isAdding}
                        className="rounded-xl border border-[#DDD7CC] bg-[#FAF8F4] px-3 py-1.5 text-sm font-semibold text-[#141413] hover:border-[#141413] hover:bg-[#EFECE4] disabled:opacity-60"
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
                        className="rounded-xl border border-[#DDD7CC] bg-white px-3.5 py-1.5 text-sm font-semibold text-[#141413] hover:border-[#141413] hover:bg-[#EFECE4]"
                      >
                        Edit
                      </button>

                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => void handleDelete(eventItem)}
                            className="rounded-xl bg-red-700 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60"
                          >
                            {isDeleting ? 'Deleting...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-xl border border-[#DDD7CC] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#57534E] hover:bg-[#EFECE4]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(eventItem.id)}
                          className="rounded-xl border border-red-300 bg-white px-3.5 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50"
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
