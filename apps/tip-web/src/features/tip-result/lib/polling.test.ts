import { describe, expect, it } from 'vitest';
import { nextPollDelay, POLL_INTERVAL_MS, POLL_WINDOW_MS } from './polling';

describe('nextPollDelay', () => {
  it('checks every 2 seconds while inside the 90 second window', () => {
    expect(nextPollDelay(0)).toBe(POLL_INTERVAL_MS);
    expect(nextPollDelay(40_000)).toBe(POLL_INTERVAL_MS);
    expect(nextPollDelay(POLL_WINDOW_MS - POLL_INTERVAL_MS)).toBe(POLL_INTERVAL_MS);
  });

  it('stops once the next check would fall after the window', () => {
    expect(nextPollDelay(POLL_WINDOW_MS - POLL_INTERVAL_MS + 1)).toBeUndefined();
    expect(nextPollDelay(POLL_WINDOW_MS)).toBeUndefined();
  });

  it('makes 45 checks in a full window, counting the first one at 0 s', () => {
    let elapsed = 0;
    let checks = 1;
    for (let delay = nextPollDelay(elapsed); delay !== undefined; delay = nextPollDelay(elapsed)) {
      elapsed += delay;
      checks += 1;
    }
    expect(elapsed).toBe(POLL_WINDOW_MS);
    expect(checks).toBe(POLL_WINDOW_MS / POLL_INTERVAL_MS + 1);
  });
});
