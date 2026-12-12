'use client';

import { useEffect, useState } from 'react';

const TICK_MS = 1000;

/** Counts whole seconds down from `start(seconds)`; `waiting` is true until it reaches zero. */
export function useCountdown() {
  const [endsAt, setEndsAt] = useState<number>();
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (endsAt === undefined) return;
    const tick = () => {
      const left = Math.ceil((endsAt - Date.now()) / TICK_MS);
      setSecondsLeft(Math.max(left, 0));
      if (left <= 0) setEndsAt(undefined);
    };
    tick();
    const timer = setInterval(tick, TICK_MS);
    return () => clearInterval(timer);
  }, [endsAt]);

  return {
    secondsLeft,
    waiting: endsAt !== undefined,
    start: (seconds: number) => setEndsAt(Date.now() + seconds * TICK_MS),
  };
}
