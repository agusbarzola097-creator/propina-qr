'use client';

import type { PublicStaff } from '@propina/bff-contract';
import { useRef, useState, type FormEvent } from 'react';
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
  type AmountDigits,
} from '../lib/amount';
import { createTip } from '../lib/create-tip';
import { newIdempotencyKey } from '../lib/idempotency-key';

export const MESSAGE_MAX_LENGTH = 140;
export const PAYER_NAME_MAX_LENGTH = 60;

type SubmitError = 'network' | 'rate-limited' | 'refused';
type Phase = 'editing' | 'submitting' | 'not-available';

export function useTipForm(staff: PublicStaff) {
  const limits = staff.amount;
  const [digits, setDigits] = useState<AmountDigits>('');
  const [message, setMessage] = useState('');
  const [payerName, setPayerName] = useState('');
  const [minChecked, setMinChecked] = useState(false);
  const [serverRejectedAmount, setServerRejectedAmount] = useState(false);
  const [submitError, setSubmitError] = useState<SubmitError>();
  const [phase, setPhase] = useState<Phase>('editing');
  const amountRef = useRef<HTMLInputElement>(null);
  // One key per attempt: any edit starts a new attempt, a retry of the same values reuses it.
  const keyRef = useRef<string | null>(null);
  // `phase` updates after the render; this closes the gap for a second tap in the same tick.
  const inFlightRef = useRef(false);

  const submitting = phase === 'submitting';
  const payable = isPayable(digits, limits);
  const issue = amountIssue(digits, limits);
  const minText = formatArs(limits.minCents);
  const maxText = formatArs(limits.maxCents);

  let amountError: string | undefined;
  if (serverRejectedAmount) amountError = t.amount.outOfRange(minText, maxText);
  else if (issue === 'too-high') amountError = t.amount.tooHigh(maxText);
  else if (issue === 'too-low' && minChecked) amountError = t.amount.tooLow(minText);

  const startNewAttempt = () => {
    keyRef.current = null;
    setServerRejectedAmount(false);
  };

  const setAmount = (next: AmountDigits) => {
    startNewAttempt();
    setDigits(next);
  };

  const submitErrorText = submitError
    ? {
        network: t.payErrors.network,
        'rate-limited': t.payErrors.rateLimited,
        refused: t.payErrors.generic,
      }[submitError]
    : undefined;

  async function pay() {
    const amountCents = amountToCents(digits);
    if (!payable || amountCents === undefined) {
      if (issue === 'too-low') setMinChecked(true);
      amountRef.current?.focus();
      return;
    }
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setSubmitError(undefined);
    setPhase('submitting');
    keyRef.current ??= newIdempotencyKey();
    const outcome = await createTip(
      { publicCode: staff.publicCode, amountCents, message, payerName },
      keyRef.current,
    );
    switch (outcome.kind) {
      case 'redirect':
        // Stays "submitting": the browser is leaving for the checkout.
        window.location.assign(outcome.checkoutUrl);
        return;
      case 'not-available':
        setPhase('not-available');
        return;
      case 'amount-out-of-range':
        inFlightRef.current = false;
        setServerRejectedAmount(true);
        setPhase('editing');
        amountRef.current?.focus();
        return;
      case 'rate-limited':
        setSubmitError('rate-limited');
        break;
      case 'network-error':
        setSubmitError('network');
        break;
      case 'refused':
        keyRef.current = null;
        setSubmitError('refused');
        break;
    }
    inFlightRef.current = false;
    setPhase('editing');
  }

  return {
    phase,
    submitting,
    amountRef,
    amountText: formatAmountDigits(digits),
    amountError,
    payable,
    payLabel: payable ? t.pay.withAmount(formatArs(amountToCents(digits) ?? 0)) : t.pay.idle,
    submitErrorText,
    message,
    payerName,
    isMarked: (suggestedCents: number) => isSuggestionMarked(digits, suggestedCents),
    changeAmount: (raw: string) => setAmount(toAmountDigits(raw, limits)),
    pickSuggestion: (cents: number) => {
      setAmount(centsToDigits(cents));
      setSubmitError(undefined);
    },
    leaveAmount: () => {
      if (issue === 'too-low') setMinChecked(true);
    },
    changeMessage: (value: string) => {
      startNewAttempt();
      setMessage(value);
    },
    changePayerName: (value: string) => {
      startNewAttempt();
      setPayerName(value);
    },
    submit: (event: FormEvent) => {
      event.preventDefault();
      if (!submitting) void pay();
    },
  };
}
