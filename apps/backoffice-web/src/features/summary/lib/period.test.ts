import { describe, expect, it } from 'vitest';
import {
  checkPeriodDraft,
  choiceFor,
  describeRange,
  presetRange,
  resolvePeriod,
  summaryPeriodHref,
} from './period';

const TODAY = '2026-12-07';

describe('presetRange', () => {
  it('este-mes covers the first to the last day', () => {
    expect(presetRange('este-mes', TODAY)).toEqual({ from: '2026-12-01', to: '2026-12-31' });
    expect(presetRange('este-mes', '2028-02-10')).toEqual({ from: '2028-02-01', to: '2028-02-29' });
  });

  it('mes-pasado crosses the year in January', () => {
    expect(presetRange('mes-pasado', TODAY)).toEqual({ from: '2026-11-01', to: '2026-11-30' });
    expect(presetRange('mes-pasado', '2026-01-15')).toEqual({
      from: '2025-12-01',
      to: '2025-12-31',
    });
  });

  it('ultimos-7 is today and the six days before', () => {
    expect(presetRange('ultimos-7', TODAY)).toEqual({ from: '2026-12-01', to: '2026-12-07' });
    expect(presetRange('ultimos-7', '2026-01-03')).toEqual({
      from: '2025-12-28',
      to: '2026-01-03',
    });
  });

  it('hoy is a single day', () => {
    expect(presetRange('hoy', TODAY)).toEqual({ from: TODAY, to: TODAY });
  });
});

describe('resolvePeriod', () => {
  it('uses desde and hasta from the URL', () => {
    expect(resolvePeriod({ desde: '2026-11-03', hasta: '2026-11-09' }, TODAY)).toEqual({
      from: '2026-11-03',
      to: '2026-11-09',
    });
  });

  it.each([
    {},
    { desde: '2026-11-03' },
    { desde: '2026-11-09', hasta: '2026-11-03' },
    { desde: 'x', hasta: 'y' },
    { desde: '2026-02-31', hasta: '2026-03-01' },
    { desde: '0002-07-12', hasta: '2026-03-01' },
    { desde: '1899-12-31', hasta: '2026-03-01' },
  ])('defaults to this month for %j', (raw) => {
    expect(resolvePeriod(raw, TODAY)).toEqual({ from: '2026-12-01', to: '2026-12-31' });
  });
});

describe('choiceFor', () => {
  it('recognises a preset by its dates', () => {
    expect(choiceFor(presetRange('mes-pasado', TODAY), TODAY)).toBe('mes-pasado');
    expect(choiceFor(presetRange('hoy', TODAY), TODAY)).toBe('hoy');
  });

  it('is "elegir" for any other range', () => {
    expect(choiceFor({ from: '2026-11-03', to: '2026-11-09' }, TODAY)).toBe('elegir');
  });
});

describe('describeRange', () => {
  it.each([
    [{ from: '2026-12-01', to: '2026-12-31' }, '1 al 31 de diciembre de 2026'],
    [{ from: '2026-11-28', to: '2026-12-04' }, '28 de noviembre al 4 de diciembre de 2026'],
    [{ from: '2026-12-28', to: '2027-01-03' }, '28 de diciembre de 2026 al 3 de enero de 2027'],
    [{ from: '2026-12-07', to: '2026-12-07' }, '7 de diciembre de 2026'],
  ])('%j', (range, text) => {
    expect(describeRange(range)).toBe(text);
  });
});

describe('summaryPeriodHref', () => {
  it('writes both dates', () => {
    expect(summaryPeriodHref({ from: '2026-12-01', to: '2026-12-31' })).toBe(
      '/resumen?desde=2026-12-01&hasta=2026-12-31',
    );
  });
});

describe('checkPeriodDraft', () => {
  it('is a range when both dates are complete and in order', () => {
    expect(checkPeriodDraft('2026-11-03', '2026-11-09')).toEqual({
      kind: 'valid',
      range: { from: '2026-11-03', to: '2026-11-09' },
    });
    expect(checkPeriodDraft('2026-11-03', '2026-11-03').kind).toBe('valid');
  });

  it('is reversed, not incomplete, when Hasta comes before Desde', () => {
    expect(checkPeriodDraft('2026-11-09', '2026-11-03')).toEqual({ kind: 'reversed' });
  });

  it.each([
    ['', '2026-11-03'],
    ['2026-11-03', ''],
    ['0002-11-03', '2026-11-09'],
    ['2026-11-03', '0202-11-09'],
  ])('is incomplete while a date is missing or half-typed (%j, %j)', (from, to) => {
    expect(checkPeriodDraft(from, to)).toEqual({ kind: 'incomplete' });
  });
});
