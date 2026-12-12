const CENTS_PER_PESO = 100;
const GROUP_SEPARATOR = '.';
const DECIMAL_SEPARATOR = ',';

/** `200000` -> `$2.000`, `200050` -> `$2.000,50` (es-AR, no space, decimals only when needed). */
export function formatArs(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const absolute = Math.abs(Math.round(cents));
  const pesos = Math.floor(absolute / CENTS_PER_PESO);
  const remainder = absolute % CENTS_PER_PESO;
  const grouped = String(pesos).replace(/\B(?=(\d{3})+(?!\d))/g, GROUP_SEPARATOR);
  const decimals =
    remainder === 0 ? '' : `${DECIMAL_SEPARATOR}${String(remainder).padStart(2, '0')}`;
  return `${sign}$${grouped}${decimals}`;
}
