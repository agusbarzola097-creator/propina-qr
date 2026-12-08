const CENTS_PER_PESO = 100;
const THOUSANDS_BOUNDARY = /\B(?=(\d{3})+(?!\d))/g;

/** `$2.000`, or `$2.000,50` with cents. Grouped by hand: ICU's `es` data skips the separator on
 *  four-digit numbers. */
export function formatArs(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const absolute = Math.abs(Math.round(cents));
  const pesos = Math.floor(absolute / CENTS_PER_PESO);
  const rest = absolute % CENTS_PER_PESO;
  const grouped = String(pesos).replace(THOUSANDS_BOUNDARY, '.');
  const decimals = rest === 0 ? '' : `,${String(rest).padStart(2, '0')}`;
  return `${sign}$${grouped}${decimals}`;
}
