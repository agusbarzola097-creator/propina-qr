const CENTS_PER_UNIT = 100;
const ARGENTINA_OFFSET_MS = -3 * 60 * 60 * 1000;

// "$ 2.000,00", written by hand so the output does not depend on the runtime's ICU data.
export function formatAmount(cents: number): string {
  const units = Math.floor(cents / CENTS_PER_UNIT)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const rest = (cents % CENTS_PER_UNIT).toString().padStart(2, '0');
  return `$ ${units},${rest}`;
}

// Argentina has no daylight saving time, so a fixed offset is enough.
export function formatClock(date: Date): string {
  const local = new Date(date.getTime() + ARGENTINA_OFFSET_MS);
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}`;
}
