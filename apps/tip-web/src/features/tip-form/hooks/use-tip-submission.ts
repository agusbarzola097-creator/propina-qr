'use client';

import { useCallback, useEffect, useRef, type Dispatch } from 'react';
import { createTip, type CreateTipInput, type CreateTipOutcome } from '../lib/create-tip';
import { discardsIdempotencyKey, type FormAction } from '../lib/form-state';
import { newIdempotencyKey } from '../lib/idempotency-key';

type SubmitInput = Omit<CreateTipInput, 'publicCode'>;

/** Sends the tip once at a time, keeping one Idempotency-Key per attempt. */
export function useTipSubmission(publicCode: string, dispatch: Dispatch<FormAction>) {
  // One key per attempt: any edit starts a new attempt, a retry of the same values reuses it.
  const keyRef = useRef<string | null>(null);
  // The reducer's phase updates after the render; this closes the gap for a second tap.
  const inFlightRef = useRef(false);

  // Back from the checkout can restore this page frozen in "submitting" (back/forward cache).
  // The key stays: the contract replays the same 201 for the same key and body.
  useEffect(() => {
    const restore = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      inFlightRef.current = false;
      dispatch({ type: 'restored' });
    };
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, [dispatch]);

  const startNewAttempt = useCallback(() => {
    keyRef.current = null;
  }, []);

  /** Resolves to undefined when a request is already in flight. */
  const submit = useCallback(
    async (input: SubmitInput): Promise<CreateTipOutcome | undefined> => {
      if (inFlightRef.current) return undefined;
      inFlightRef.current = true;
      dispatch({ type: 'submit-started' });
      keyRef.current ??= newIdempotencyKey();
      const outcome = await createTip({ publicCode, ...input }, keyRef.current);
      if (outcome.kind === 'redirect') {
        // Stays in flight: the browser is leaving for the checkout.
        window.location.assign(outcome.checkoutUrl);
        return outcome;
      }
      if (discardsIdempotencyKey(outcome)) keyRef.current = null;
      inFlightRef.current = false;
      dispatch({ type: 'answered', outcome });
      return outcome;
    },
    [publicCode, dispatch],
  );

  return { submit, startNewAttempt };
}
