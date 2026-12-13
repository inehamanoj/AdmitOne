import type { EventCategory, EventCategoryInput } from '../types/api';

const currencyFormatter = new Intl.NumberFormat(undefined, {
  style: 'currency',
  currency: 'USD',
});

const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

const timeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: 'numeric',
  minute: '2-digit',
});

/**
 * Converts integer cents from the API to a localized currency string.
 */
export function formatPriceFromCents(cents: number): string {
  return currencyFormatter.format(cents / 100);
}

/**
 * Converts a UTC ISO date-time string into the user's local date and time.
 */
export function formatLocalDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return dateTimeFormatter.format(date);
}

export function formatLocalDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return dateFormatter.format(date);
}

export function formatLocalTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return timeFormatter.format(date);
}

export const EVENT_CATEGORY_META: Record<
  EventCategory,
  { label: string; badgeClass: string }
> = {
  CONCERT: {
    label: 'Concert',
    badgeClass: 'bg-[#FDECE6] text-[#A83515] border-[#F6C8B8]',
  },
  CONFERENCE: {
    label: 'Conference',
    badgeClass: 'bg-[#E6F0F8] text-[#184E77] border-[#BDD6EA]',
  },
  SPORTS: {
    label: 'Sports',
    badgeClass: 'bg-[#E7F4EC] text-[#166534] border-[#BBE0C8]',
  },
  THEATRE: {
    label: 'Theatre',
    badgeClass: 'bg-[#F4ECF7] text-[#6B21A8] border-[#DFC7EA]',
  },
};

export const EVENT_CATEGORY_OPTIONS: ReadonlyArray<{
  value: EventCategoryInput;
  label: string;
}> = [
  { value: 'concert', label: 'Concert' },
  { value: 'conference', label: 'Conference' },
  { value: 'sports', label: 'Sports' },
  { value: 'theatre', label: 'Theatre' },
];

export function categoryToInput(category: EventCategory): EventCategoryInput {
  switch (category) {
    case 'CONCERT':
      return 'concert';
    case 'CONFERENCE':
      return 'conference';
    case 'SPORTS':
      return 'sports';
    case 'THEATRE':
      return 'theatre';
  }
}

/**
 * Formats a UTC ISO timestamp as YYYY-MM-DDTHH:mm in the user's local timezone
 * for <input type="datetime-local">.
 */
export function toLocalDateTimeInputValue(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const pad = (value: number) => String(value).padStart(2, '0');
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}
