import type { AmountDigits } from './amount';
import type { CreateTipOutcome } from './create-tip';

export type SubmitError = 'network' | 'rate-limited' | 'refused';
export type Phase = 'editing' | 'submitting' | 'not-available';

export interface FormState {
  digits: AmountDigits;
  message: string;
  payerName: string;
  /** The minimum error shows only once the user has left the field or tapped Pagar. */
  minChecked: boolean;
  serverRejectedAmount: boolean;
  submitError: SubmitError | undefined;
  phase: Phase;
}

export type FormAction =
  | { type: 'amount-edited'; digits: AmountDigits }
  | { type: 'message-edited'; value: string }
  | { type: 'payer-name-edited'; value: string }
  | { type: 'minimum-checked' }
  | { type: 'submit-started' }
  | { type: 'answered'; outcome: Exclude<CreateTipOutcome, { kind: 'redirect' }> }
  | { type: 'restored' };

export const initialFormState: FormState = {
  digits: '',
  message: '',
  payerName: '',
  minChecked: false,
  serverRejectedAmount: false,
  submitError: undefined,
  phase: 'editing',
};

function answer(state: FormState, outcome: CreateTipOutcome): FormState {
  switch (outcome.kind) {
    case 'not-available':
      return { ...state, phase: 'not-available' };
    case 'amount-out-of-range':
      return { ...state, serverRejectedAmount: true, phase: 'editing' };
    case 'rate-limited':
      return { ...state, submitError: 'rate-limited', phase: 'editing' };
    case 'network-error':
      return { ...state, submitError: 'network', phase: 'editing' };
    case 'refused':
      return { ...state, submitError: 'refused', phase: 'editing' };
    case 'redirect':
      return state;
  }
}

export function formReducer(state: FormState, action: FormAction): FormState {
  switch (action.type) {
    case 'amount-edited':
      return {
        ...state,
        digits: action.digits,
        minChecked: false,
        serverRejectedAmount: false,
        submitError: undefined,
      };
    case 'message-edited':
      return { ...state, message: action.value, serverRejectedAmount: false };
    case 'payer-name-edited':
      return { ...state, payerName: action.value, serverRejectedAmount: false };
    case 'minimum-checked':
      return { ...state, minChecked: true };
    case 'submit-started':
      return { ...state, submitError: undefined, phase: 'submitting' };
    case 'answered':
      return answer(state, action.outcome);
    case 'restored':
      return state.phase === 'submitting' ? { ...state, phase: 'editing' } : state;
  }
}

/** A refused request spent its key; every other failure may be retried with the same one. */
export function discardsIdempotencyKey(outcome: CreateTipOutcome): boolean {
  return outcome.kind === 'refused';
}
