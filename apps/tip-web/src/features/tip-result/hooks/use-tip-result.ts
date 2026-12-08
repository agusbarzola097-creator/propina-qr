'use client';

import type { TipResult } from '@propina/bff-contract';
import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchTipResult } from '../lib/fetch-tip-result';
import { nextPollDelay } from '../lib/polling';

export type ResultView =
  | { kind: 'loading' }
  | { kind: 'found'; tip: TipResult }
  | { kind: 'not-found' }
  | { kind: 'failed' };

export function useTipResult(tipId: string) {
  const [view, setView] = useState<ResultView>({ kind: 'loading' });
  const [windowOver, setWindowOver] = useState(false);
  const [checking, setChecking] = useState(false);
  const [lastCheckedAt, setLastCheckedAt] = useState<Date>();
  // A new run restarts the 90 s window (the retry after a failed first check).
  const [run, setRun] = useState(0);
  const lastTipRef = useRef<TipResult>(undefined);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const startedAt = Date.now();

    async function poll() {
      const lookup = await fetchTipResult(tipId);
      if (cancelled) return;
      if (lookup.kind === 'found') {
        lastTipRef.current = lookup.tip;
        setView(lookup);
        if (lookup.tip.status !== 'pending') return;
      } else if (lookup.kind === 'not-found' || lastTipRef.current === undefined) {
        // A failure before the first answer is shown; one in the middle of polling is ignored.
        setView(lookup);
        return;
      }
      const delay = nextPollDelay(Date.now() - startedAt);
      if (delay === undefined) setWindowOver(true);
      else timer = setTimeout(() => void poll(), delay);
    }

    lastTipRef.current = undefined;
    void poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [tipId, run]);

  const retry = useCallback(() => {
    setView({ kind: 'loading' });
    setWindowOver(false);
    setRun((current) => current + 1);
  }, []);

  const checkAgain = useCallback(async () => {
    setChecking(true);
    const lookup = await fetchTipResult(tipId);
    if (lookup.kind === 'found') {
      lastTipRef.current = lookup.tip;
      setView(lookup);
      setLastCheckedAt(new Date());
    } else if (lookup.kind === 'not-found') setView(lookup);
    else setLastCheckedAt(new Date());
    setChecking(false);
  }, [tipId]);

  return { view, windowOver, checking, lastCheckedAt, retry, checkAgain };
}
