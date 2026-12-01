import type { Config } from '@inventory/contracts';

// Presentation only. A missing value stays missing (constitution III), and nothing here
// computes a business figure.
type Value = number | null;

export function formatters({ locale, currency }: Pick<Config, 'locale' | 'currency'>) {
  const money = new Intl.NumberFormat(locale, { style: 'currency', currency });
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 });
  return {
    money: (value: Value) => (value === null ? null : money.format(value)),
    number: (value: Value) => (value === null ? null : number.format(value)),
    /** Takes a percentage from 0 to 100. */
    percent: (value: Value) => (value === null ? null : percent.format(value / 100)),
    /** A date without a time, which is the same day in every time zone. */
    date: (date: string | null) =>
      date === null
        ? null
        : new Intl.DateTimeFormat(locale, {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            timeZone: 'UTC',
          }).format(new Date(`${date}T00:00:00Z`)),
    /** An instant as a date and time in one time zone, with the zone named. */
    dateTime: (instant: string, timeZone: string) =>
      new Intl.DateTimeFormat(locale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        timeZone,
        timeZoneName: 'short',
      }).format(new Date(instant)),
  };
}
