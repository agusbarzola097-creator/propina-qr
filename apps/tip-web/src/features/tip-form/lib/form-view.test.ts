import { describe, expect, it } from 'vitest';
import { initialFormState, type FormState } from './form-state';
import { deriveFormView } from './form-view';

const limits = { minCents: 10_000, maxCents: 10_000_000, suggestedCents: [] };
const state = (patch: Partial<FormState> = {}): FormState => ({ ...initialFormState, ...patch });

describe('deriveFormView', () => {
  it('is not payable and uses the idle label without an amount', () => {
    const view = deriveFormView(state(), limits);
    expect(view).toMatchObject({ payable: false, amountCents: undefined, submitting: false });
  });

  it('labels the button with the amount once it is payable', () => {
    const view = deriveFormView(state({ digits: '2000' }), limits);
    expect(view.payable).toBe(true);
    expect(view.amountCents).toBe(200_000);
    expect(view.payLabel).toContain('$');
  });

  it('flags a too-low amount and marks the matching suggestion', () => {
    const view = deriveFormView(state({ digits: '50' }), limits);
    expect(view.tooLow).toBe(true);
    expect(view.isMarked(5_000)).toBe(true);
    expect(view.isMarked(10_000)).toBe(false);
  });

  it('reports submitting from the phase', () => {
    expect(deriveFormView(state({ phase: 'submitting' }), limits).submitting).toBe(true);
  });
});
