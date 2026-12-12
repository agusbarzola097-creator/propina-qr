export const POLL_INTERVAL_MS = 2_000;
export const POLL_WINDOW_MS = 90_000;

/** Wait before the next check, or `undefined` once the 90 s window is over. */
export function nextPollDelay(elapsedMs: number): number | undefined {
  const nextCheckAt = elapsedMs + POLL_INTERVAL_MS;
  return nextCheckAt > POLL_WINDOW_MS ? undefined : POLL_INTERVAL_MS;
}
