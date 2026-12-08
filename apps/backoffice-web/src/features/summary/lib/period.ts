import { dateOnlySchema } from '@propina/bff-contract';
import { firstParam, type RawSearchParams } from '@/shared/url/search-params';
import { summaryHref } from './routes';

export interface DateRange {
  readonly from: string;
  readonly to: string;
}

export const PRESETS = ['este-mes', 'mes-pasado', 'ultimos-7', 'hoy'] as const;
export type Preset = (typeof PRESETS)[number];
export type PeriodChoice = Preset | 'elegir';

export const PRESET_LABEL: Record<PeriodChoice, string> = {
  'este-mes': 'Este mes',
  'mes-pasado': 'Mes pasado',
  'ultimos-7': 'Últimos 7 días',
  hoy: 'Hoy',
  elegir: 'Elegir fechas',
};

const DAYS_IN_LAST_WEEK = 7;
const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

interface Ymd {
  readonly year: number;
  readonly month: number; // 1-12
  readonly day: number;
}

function parseYmd(value: string): Ymd {
  const [year = 0, month = 0, day = 0] = value.split('-').map(Number);
  return { year, month, day };
}

function toIso({ year, month, day }: Ymd): string {
  return new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10);
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function addDays(value: string, days: number): string {
  const { year, month, day } = parseYmd(value);
  return toIso({ year, month, day: day + days });
}

export function presetRange(preset: Preset, today: string): DateRange {
  const { year, month } = parseYmd(today);
  switch (preset) {
    case 'este-mes':
      return {
        from: toIso({ year, month, day: 1 }),
        to: toIso({ year, month, day: daysInMonth(year, month) }),
      };
    case 'mes-pasado': {
      const previous = month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };
      return {
        from: toIso({ ...previous, day: 1 }),
        to: toIso({ ...previous, day: daysInMonth(previous.year, previous.month) }),
      };
    }
    case 'ultimos-7':
      return { from: addDays(today, -(DAYS_IN_LAST_WEEK - 1)), to: today };
    case 'hoy':
      return { from: today, to: today };
  }
}

/** `desde` and `hasta` from the URL when both are valid dates in order, else the current month. */
export function resolvePeriod(raw: RawSearchParams, today: string): DateRange {
  const from = firstParam(raw, 'desde');
  const to = firstParam(raw, 'hasta');
  if (
    from &&
    to &&
    dateOnlySchema.safeParse(from).success &&
    dateOnlySchema.safeParse(to).success &&
    from <= to
  ) {
    return { from, to };
  }
  return presetRange('este-mes', today);
}

/** Which preset a range is, if any; the picker shows "Elegir fechas" otherwise. */
export function choiceFor(range: DateRange, today: string): PeriodChoice {
  const match = PRESETS.find((preset) => {
    const candidate = presetRange(preset, today);
    return candidate.from === range.from && candidate.to === range.to;
  });
  return match ?? 'elegir';
}

export function summaryPeriodHref(range: DateRange): string {
  return `${summaryHref}?desde=${range.from}&hasta=${range.to}`;
}

/** "1 al 31 de diciembre de 2026", "28 de noviembre al 4 de diciembre de 2026". */
export function describeRange({ from, to }: DateRange): string {
  const start = parseYmd(from);
  const end = parseYmd(to);
  const monthName = (value: Ymd) => MONTHS[value.month - 1];
  const endText = `${end.day} de ${monthName(end)} de ${end.year}`;
  if (from === to) return endText;
  if (start.year !== end.year) {
    return `${start.day} de ${monthName(start)} de ${start.year} al ${endText}`;
  }
  if (start.month !== end.month) return `${start.day} de ${monthName(start)} al ${endText}`;
  return `${start.day} al ${endText}`;
}
