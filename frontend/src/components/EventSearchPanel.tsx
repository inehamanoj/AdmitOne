import { useState, type FormEvent } from 'react';
import type { EventCategoryInput } from '../types/api';
import { EVENT_CATEGORY_OPTIONS } from '../utils/format';

export interface FilterFormState {
  name: string;
  venue: string;
  category: '' | EventCategoryInput;
  fromDate: string;
  toDate: string;
  minPriceDollars: string;
  maxPriceDollars: string;
}

export const INITIAL_FILTERS: FilterFormState = {
  name: '',
  venue: '',
  category: '',
  fromDate: '',
  toDate: '',
  minPriceDollars: '',
  maxPriceDollars: '',
};

interface EventSearchPanelProps {
  filters: FilterFormState;
  isLoading: boolean;
  filterError: string | null;
  onChange: (nextFilters: FilterFormState) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onRemoveFilter: (key: keyof FilterFormState) => void;
  onClearAll: () => void;
}

interface ActiveFilterChip {
  key: keyof FilterFormState;
  label: string;
  removeLabel: string;
}

const ADVANCED_PANEL_ID = 'event-advanced-filters';

const CONTROL_BASE_CLASS =
  'h-11 w-full rounded-xl border border-border bg-surface text-sm text-ink placeholder:text-ink-muted transition-colors motion-reduce:transition-none focus:border-accent focus:bg-surface-raised focus:outline-none focus:ring-2 focus:ring-focus-ring';

const chipDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
});

function formatChipDate(dateStr: string): string {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return dateStr;
  }
  return chipDateFormatter.format(parsed);
}

function countActiveAdvancedFilters(filters: FilterFormState): number {
  let count = 0;
  if (filters.venue.trim()) count += 1;
  if (filters.minPriceDollars.trim()) count += 1;
  if (filters.maxPriceDollars.trim()) count += 1;
  if (filters.fromDate) count += 1;
  if (filters.toDate) count += 1;
  return count;
}

function getActiveFilterChips(filters: FilterFormState): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = [];

  if (filters.name.trim()) {
    chips.push({
      key: 'name',
      label: `Search: ${filters.name.trim()}`,
      removeLabel: 'Remove search filter',
    });
  }

  if (filters.category) {
    const categoryLabel =
      EVENT_CATEGORY_OPTIONS.find((opt) => opt.value === filters.category)?.label ??
      filters.category;
    chips.push({
      key: 'category',
      label: `Category: ${categoryLabel}`,
      removeLabel: 'Remove category filter',
    });
  }

  if (filters.venue.trim()) {
    chips.push({
      key: 'venue',
      label: `Venue: ${filters.venue.trim()}`,
      removeLabel: 'Remove venue filter',
    });
  }

  if (filters.minPriceDollars.trim()) {
    chips.push({
      key: 'minPriceDollars',
      label: `Min: $${filters.minPriceDollars.trim()}`,
      removeLabel: 'Remove minimum price filter',
    });
  }

  if (filters.maxPriceDollars.trim()) {
    chips.push({
      key: 'maxPriceDollars',
      label: `Max: $${filters.maxPriceDollars.trim()}`,
      removeLabel: 'Remove maximum price filter',
    });
  }

  if (filters.fromDate) {
    chips.push({
      key: 'fromDate',
      label: `From ${formatChipDate(filters.fromDate)}`,
      removeLabel: 'Remove start date filter',
    });
  }

  if (filters.toDate) {
    chips.push({
      key: 'toDate',
      label: `To ${formatChipDate(filters.toDate)}`,
      removeLabel: 'Remove end date filter',
    });
  }

  return chips;
}

export function EventSearchPanel({
  filters,
  isLoading,
  filterError,
  onChange,
  onSubmit,
  onRemoveFilter,
  onClearAll,
}: EventSearchPanelProps) {
  const [isAdvancedOpen, setIsAdvancedOpen] = useState<boolean>(
    () => countActiveAdvancedFilters(filters) > 0,
  );

  const activeAdvancedCount = countActiveAdvancedFilters(filters);
  const activeChips = getActiveFilterChips(filters);

  return (
    <section aria-label="Search and filter events" className="pb-2">
      <form onSubmit={onSubmit} className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center md:flex-nowrap">
          <div className="relative min-w-0 flex-1 sm:min-w-[11rem]">
            <label htmlFor="filter-name" className="sr-only">
              Search events
            </label>
            <svg
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path strokeLinecap="round" d="m20 20-3.5-3.5" />
            </svg>
            <input
              id="filter-name"
              type="text"
              value={filters.name}
              onChange={(e) => onChange({ ...filters, name: e.target.value })}
              placeholder="Search events"
              className={`${CONTROL_BASE_CLASS} pl-10 pr-3`}
            />
          </div>

          <div className="w-full sm:w-44 md:w-48 md:shrink-0">
            <label htmlFor="filter-category" className="sr-only">
              Category
            </label>
            <select
              id="filter-category"
              value={filters.category}
              onChange={(e) =>
                onChange({
                  ...filters,
                  category: e.target.value as FilterFormState['category'],
                })
              }
              className={`${CONTROL_BASE_CLASS} px-3`}
            >
              <option value="">All categories</option>
              {EVENT_CATEGORY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex h-11 w-full shrink-0 items-center justify-center rounded-xl bg-accent px-5 text-sm font-semibold text-accent-ink transition-colors motion-reduce:transition-none hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg sm:w-auto"
          >
            Search
          </button>

          <button
            type="button"
            aria-expanded={isAdvancedOpen}
            aria-controls={ADVANCED_PANEL_ID}
            onClick={() => setIsAdvancedOpen((prev) => !prev)}
            className="inline-flex h-11 w-full shrink-0 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-ink transition-colors motion-reduce:transition-none hover:bg-surface-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg sm:w-auto"
          >
            <span>More filters</span>
            {activeAdvancedCount > 0 && (
              <span className="inline-flex items-center rounded-full bg-accent/15 px-1.5 py-0.5 text-xs font-semibold tabular-nums text-accent">
                ({activeAdvancedCount})
              </span>
            )}
            <svg
              className={`h-4 w-4 text-ink-muted transition-transform motion-reduce:transition-none ${
                isAdvancedOpen ? 'rotate-180' : ''
              }`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
            </svg>
          </button>
        </div>

        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {activeChips.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex min-h-11 items-center gap-1 rounded-full border border-border bg-surface pl-3 pr-1 text-xs font-medium text-ink"
              >
                <span>{chip.label}</span>
                <button
                  type="button"
                  onClick={() => onRemoveFilter(chip.key)}
                  aria-label={chip.removeLabel}
                  className="inline-flex h-11 w-11 -mr-1 items-center justify-center rounded-full text-ink-muted transition-colors motion-reduce:transition-none hover:bg-surface-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <svg
                    className="h-3 w-3"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              </span>
            ))}

            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex min-h-11 items-center rounded-lg px-2 py-2 text-xs font-semibold text-accent underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              Clear all
            </button>
          </div>
        )}

        <div
          id={ADVANCED_PANEL_ID}
          hidden={!isAdvancedOpen}
          className={
            isAdvancedOpen ? 'grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2 lg:grid-cols-5' : 'hidden'
          }
        >
          <div>
            <label htmlFor="filter-venue" className="mb-1 block text-xs font-semibold text-ink-muted">
              Venue
            </label>
            <input
              id="filter-venue"
              type="text"
              value={filters.venue}
              onChange={(e) => onChange({ ...filters, venue: e.target.value })}
              placeholder="Any venue"
              className={`${CONTROL_BASE_CLASS} px-3`}
            />
          </div>

          <div>
            <label
              htmlFor="filter-min-price"
              className="mb-1 block text-xs font-semibold text-ink-muted"
            >
              Min price ($)
            </label>
            <input
              id="filter-min-price"
              type="number"
              min="0"
              step="0.01"
              value={filters.minPriceDollars}
              onChange={(e) => onChange({ ...filters, minPriceDollars: e.target.value })}
              placeholder="0"
              className={`${CONTROL_BASE_CLASS} px-3`}
            />
          </div>

          <div>
            <label
              htmlFor="filter-max-price"
              className="mb-1 block text-xs font-semibold text-ink-muted"
            >
              Max price ($)
            </label>
            <input
              id="filter-max-price"
              type="number"
              min="0"
              step="0.01"
              value={filters.maxPriceDollars}
              onChange={(e) => onChange({ ...filters, maxPriceDollars: e.target.value })}
              placeholder="250"
              className={`${CONTROL_BASE_CLASS} px-3`}
            />
          </div>

          <div>
            <label htmlFor="filter-from" className="mb-1 block text-xs font-semibold text-ink-muted">
              From date
            </label>
            <input
              id="filter-from"
              type="date"
              value={filters.fromDate}
              onChange={(e) => onChange({ ...filters, fromDate: e.target.value })}
              className={`${CONTROL_BASE_CLASS} px-3`}
            />
          </div>

          <div>
            <label htmlFor="filter-to" className="mb-1 block text-xs font-semibold text-ink-muted">
              To date
            </label>
            <input
              id="filter-to"
              type="date"
              value={filters.toDate}
              onChange={(e) => onChange({ ...filters, toDate: e.target.value })}
              className={`${CONTROL_BASE_CLASS} px-3`}
            />
          </div>
        </div>

        {filterError && (
          <p role="alert" className="text-xs font-medium text-danger">
            {filterError}
          </p>
        )}
      </form>
    </section>
  );
}
