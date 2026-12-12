import { dateOnlySchema } from '@propina/bff-contract';

export const TIME_ZONE = 'America/Argentina/Buenos_Aires';

const DATE_TIME_FORMAT = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const DAY_FORMAT = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function partsOf(format: Intl.DateTimeFormat, date: Date): Record<string, string> {
  const parts: Record<string, string> = {};
  for (const part of format.formatToParts(date)) parts[part.type] = part.value;
  return parts;
}

/** `2026-12-07T15:04:05.000Z` -> `07/12/2026 12:04` in Buenos Aires. */
export function formatDateTime(iso: string): string {
  const p = partsOf(DATE_TIME_FORMAT, new Date(iso));
  return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}`;
}

/** The calendar day (`YYYY-MM-DD`) it is in Buenos Aires at that instant. */
export function dayInBuenosAires(now: Date): string {
  const p = partsOf(DAY_FORMAT, now);
  return `${p.year}-${p.month}-${p.day}`;
}

/** Earliest day the api accepts in a date filter; anything before is a 400. */
export const MIN_DATE = '1900-01-01';

/** A complete `YYYY-MM-DD` the api accepts: real calendar day, not before `MIN_DATE`. */
export function isAcceptedDate(value: string | undefined): value is string {
  return value !== undefined && dateOnlySchema.safeParse(value).success && value >= MIN_DATE;
}
