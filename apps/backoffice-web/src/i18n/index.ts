import type { Dictionary } from './dictionary';
import { es } from './es';

/** The backoffice ships one locale; the dictionary stays typed so a second one is a new file. */
export const t: Dictionary = es;
