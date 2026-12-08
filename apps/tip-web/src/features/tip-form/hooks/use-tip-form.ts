import type { PublicStaff } from '@propina/bff-contract';
import { useReducer, useRef, type FormEvent } from 'react';
import { centsToDigits, toAmountDigits } from '../lib/amount';
import { formReducer, initialFormState, type FormAction } from '../lib/form-state';
import { deriveFormView } from '../lib/form-view';
import { useTipSubmission } from './use-tip-submission';

export const MESSAGE_MAX_LENGTH = 140;
export const PAYER_NAME_MAX_LENGTH = 60;

export function useTipForm(staff: PublicStaff) {
  const limits = staff.amount;
  const [state, dispatch] = useReducer(formReducer, initialFormState);
  const amountRef = useRef<HTMLInputElement>(null);
  const { submit, startNewAttempt } = useTipSubmission(staff.publicCode, dispatch);
  const { amountCents, tooLow, ...view } = deriveFormView(state, limits);

  const edit = (action: FormAction) => {
    startNewAttempt();
    dispatch(action);
  };

  async function pay() {
    if (!view.payable || amountCents === undefined) {
      if (tooLow) dispatch({ type: 'minimum-checked' });
      amountRef.current?.focus();
      return;
    }
    const { message, payerName } = state;
    const outcome = await submit({ amountCents, message, payerName });
    if (outcome?.kind === 'amount-out-of-range') amountRef.current?.focus();
  }

  return {
    ...view,
    phase: state.phase,
    amountRef,
    message: state.message,
    payerName: state.payerName,
    changeAmount: (raw: string) =>
      edit({ type: 'amount-edited', digits: toAmountDigits(raw, limits) }),
    pickSuggestion: (cents: number) =>
      edit({ type: 'amount-edited', digits: centsToDigits(cents) }),
    leaveAmount: () => {
      if (tooLow) dispatch({ type: 'minimum-checked' });
    },
    changeMessage: (value: string) => edit({ type: 'message-edited', value }),
    changePayerName: (value: string) => edit({ type: 'payer-name-edited', value }),
    submit: (event: FormEvent) => {
      event.preventDefault();
      if (!view.submitting) void pay();
    },
  };
}
