'use client';

import { useCallback, useEffect, useReducer, useState, type Dispatch } from 'react';
import { tipFormHref } from '../tip-form/lib/routes';
import { fetchTipResult } from './lib/fetch-tip-result';
import { nextPollDelay } from './lib/polling';
import {
  initialResultState,
  resultReducer,
  retryHrefOf,
  shouldKeepPolling,
  type ResultAction,
} from './lib/result-state';

/** Polls while the payment is pending; `run` restarts it (and the 90 s window). */
function useTipPolling(tipId: string, run: number, dispatch: Dispatch<ResultAction>) {
  useEffect(() => {
    let cancelled = false;
    let seenTip = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const startedAt = Date.now();

    async function poll() {
      const lookup = await fetchTipResult(tipId);
      if (cancelled) return;
      dispatch({ type: 'polled', lookup });
      seenTip ||= lookup.kind === 'found';
      if (!shouldKeepPolling(lookup, seenTip)) return;
      const delay = nextPollDelay(Date.now() - startedAt);
      if (delay === undefined) dispatch({ type: 'window-over' });
      else timer = setTimeout(() => void poll(), delay);
    }

    void poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [tipId, run, dispatch]);
}

export function useTipResult(tipId: string) {
  const [state, dispatch] = useReducer(resultReducer, initialResultState);
  const [run, setRun] = useState(0);
  useTipPolling(tipId, run, dispatch);

  const retry = useCallback(() => {
    dispatch({ type: 'retried' });
    setRun((current) => current + 1);
  }, []);

  const checkAgain = useCallback(async () => {
    dispatch({ type: 'check-started' });
    const lookup = await fetchTipResult(tipId);
    dispatch({ type: 'check-finished', lookup, at: new Date() });
  }, [tipId]);

  return { ...state, retryHref: retryHrefOf(state.view, tipFormHref), retry, checkAgain };
}
