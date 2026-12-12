import { describe, expect, it } from 'vitest';
import {
  discardsIdempotencyKey,
  formReducer,
  initialFormState,
  type FormState,
} from './form-state';

const state = (patch: Partial<FormState> = {}): FormState => ({ ...initialFormState, ...patch });

describe('formReducer', () => {
  it('clears the checked minimum when the amount is edited again', () => {
    const checked = formReducer(state({ digits: '5' }), { type: 'minimum-checked' });
    expect(checked.minChecked).toBe(true);
    expect(formReducer(checked, { type: 'amount-edited', digits: '50' }).minChecked).toBe(false);
  });

  it('clears a stale submit error and a rejected amount when the amount changes', () => {
    const edited = formReducer(state({ submitError: 'network', serverRejectedAmount: true }), {
      type: 'amount-edited',
      digits: '2000',
    });
    expect(edited).toMatchObject({ submitError: undefined, serverRejectedAmount: false });
  });

  it.each([
    ['message-edited', 'hola'],
    ['payer-name-edited', 'Ana'],
  ] as const)('keeps the rejected amount through a %s', (type, value) => {
    const edited = formReducer(state({ serverRejectedAmount: true }), { type, value });
    expect(edited.serverRejectedAmount).toBe(true);
  });

  it('keeps the submit error through a message edit', () => {
    const edited = formReducer(state({ submitError: 'network' }), {
      type: 'message-edited',
      value: 'hola',
    });
    expect(edited.submitError).toBe('network');
  });

  it('moves to submitting and drops the previous submit error', () => {
    const started = formReducer(state({ submitError: 'refused' }), { type: 'submit-started' });
    expect(started).toMatchObject({ phase: 'submitting', submitError: undefined });
  });

  it.each([
    ['rate-limited', 'rate-limited'],
    ['network-error', 'network'],
    ['refused', 'refused'],
  ] as const)('shows %s and returns to editing', (kind, submitError) => {
    const answered = formReducer(state({ phase: 'submitting' }), {
      type: 'answered',
      outcome: { kind },
    });
    expect(answered).toMatchObject({ phase: 'editing', submitError });
  });

  it('flags the amount when the bff rejects it', () => {
    const answered = formReducer(state({ phase: 'submitting' }), {
      type: 'answered',
      outcome: { kind: 'amount-out-of-range' },
    });
    expect(answered).toMatchObject({ phase: 'editing', serverRejectedAmount: true });
  });

  it('shows the unavailable screen when the code is gone', () => {
    const answered = formReducer(state({ phase: 'submitting' }), {
      type: 'answered',
      outcome: { kind: 'not-available' },
    });
    expect(answered.phase).toBe('not-available');
  });

  it('returns to editing when the page is restored from the back/forward cache', () => {
    const restored = formReducer(state({ phase: 'submitting', digits: '2000' }), {
      type: 'restored',
    });
    expect(restored).toMatchObject({ phase: 'editing', digits: '2000' });
  });

  it('leaves other phases alone on restore', () => {
    const unavailable = state({ phase: 'not-available' });
    expect(formReducer(unavailable, { type: 'restored' })).toBe(unavailable);
  });
});

describe('discardsIdempotencyKey', () => {
  it('spends the key only on a refusal', () => {
    expect(discardsIdempotencyKey({ kind: 'refused' })).toBe(true);
    expect(discardsIdempotencyKey({ kind: 'network-error' })).toBe(false);
    expect(discardsIdempotencyKey({ kind: 'rate-limited' })).toBe(false);
  });
});
