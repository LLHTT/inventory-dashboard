// The only timezone conversion (BR-05). Dates are store-local `YYYY-MM-DD` text.

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const DAY = 86_400_000;

const midnightUtc = (date: string) => Date.parse(`${date}T00:00:00Z`);
const fromUtc = (time: number) => new Date(time).toISOString().slice(0, 10);

export function isCalendarDate(value: string): boolean {
  if (!DATE_ONLY.test(value)) return false;
  const time = midnightUtc(value);
  // Rejects days such as 30 February, which would otherwise roll over.
  return Number.isFinite(time) && fromUtc(time) === value;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

/** Kept for each zone: making one is slow, and a list converts once for each vehicle. */
function formatterFor(timeZone: string) {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    formatters.set(timeZone, formatter);
  }
  return formatter;
}

/** A timestamp becomes the date in the store's zone; a date-only value already is one. */
export function toStoreDate(instant: Date | string, timeZone: string): string {
  if (typeof instant === 'string' && DATE_ONLY.test(instant)) return instant;
  const parts = formatterFor(timeZone).formatToParts(new Date(instant));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((entry) => entry.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export const storeToday = (timeZone: string, now: Date) => toStoreDate(now, timeZone);

export const daysBetween = (from: string, to: string) =>
  Math.round((midnightUtc(to) - midnightUtc(from)) / DAY);

export const addDays = (date: string, days: number) => fromUtc(midnightUtc(date) + days * DAY);

/** BR-04, BR-05: the one definition of days in stock. The entry date is day 0. */
export const daysInStock = (inStockSince: string, timeZone: string, now: Date) =>
  daysBetween(inStockSince, storeToday(timeZone, now));
