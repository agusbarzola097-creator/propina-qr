'use client';

import type { PublicStaff } from '@propina/bff-contract';
import { useReducer, useRef, type FormEvent } from 'react';
import { t } from '../../../i18n';
import { formatArs } from '../../../shared/money/format-ars';
import {
  amountIssue,
  amountToCents,
  centsToDigits,
  formatAmountDigits,
  isPayable,
  isSuggestionMarked,
  toAmountDigits,
} from '../lib/amount';
import { amountErrorText, submitErrorText } from '../lib/amount-feedback';
import { formReducer, initialFormState } from '../lib/form-state';
import { useTipSubmission } from './use-tip-submission';

export const MESSAGE_MAX_LENGTH = 140;
export const PAYER_NAME_MAX_LENGTH = 60;

export function useTipForm(staff: PublicStaff) {
  const limits = staff.amount;
  const [state, dispatch] = useReducer(formReducer, initialFormState);
  const amountRef = useRef<HTMLInputElement>(null);
  const { submit, startNewAttempt } = useTipSubmission(staff.publicCode, dispatch);
  const { digits, message, payerName } = state;
  const submitting = state.phase === 'submitting';
  const payable = isPayable(digits, limits);
  const amountCents = amountToCents(digits);
  const tooLow = amountIssue(digits, limits) === 'too-low';

  const editAmount = (next: string) => {
    startNewAttempt();
    dispatch({ type: 'amount-edited', digits: next });
  };

  async function pay() {
    if (!payable || amountCents === undefined) {
      if (tooLow) dispatch({ type: 'minimum-checked' });
      amountRef.current?.focus();
      return;
    }
    const outcome = await submit({ amountCents, message, payerName });
    if (outcome?.kind === 'amount-out-of-range') amountRef.current?.focus();
  }

  return {
    phase: state.phase,
    submitting,
    amountRef,
    amountText: formatAmountDigits(digits),
    amountError: amountErrorText(state, limits),
    payable,
    payLabel: payable ? t.pay.withAmount(formatArs(amountCents ?? 0)) : t.pay.idle,
    submitErrorText: submitErrorText(state.submitError),
    message,
    payerName,
    isMarked: (suggestedCents: number) => isSuggestionMarked(digits, suggestedCents),
    changeAmount: (raw: string) => editAmount(toAmountDigits(raw, limits)),
    pickSuggestion: (cents: number) => editAmount(centsToDigits(cents)),
    leaveAmount: () => {
      if (tooLow) dispatch({ type: 'minimum-checked' });
    },
    changeMessage: (value: string) => {
      startNewAttempt();
      dispatch({ type: 'message-edited', value });
    },
    changePayerName: (value: string) => {
      startNewAttempt();
      dispatch({ type: 'payer-name-edited', value });
    },
    submit: (event: FormEvent) => {
      event.preventDefault();
      if (!submitting) void pay();
    },
  };
}
