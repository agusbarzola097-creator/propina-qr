import { afterEach, describe, expect, it, vi } from 'vitest';
import { startIntervalTask } from './interval-scheduler.js';

describe('startIntervalTask', () => {
  afterEach(() => vi.useRealTimers());

  it('runs on every interval and reports a failed run without stopping', async () => {
    vi.useFakeTimers();
    const run = vi.fn().mockRejectedValueOnce(new Error('boom')).mockResolvedValue(undefined);
    const onError = vi.fn();
    const task = startIntervalTask({ intervalMs: 100, run, onError });

    await vi.advanceTimersByTimeAsync(100);
    expect(onError).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(200);
    expect(run).toHaveBeenCalledTimes(3);
    await task.stop();
  });

  it('never overlaps two runs and stop waits for the one in flight', async () => {
    vi.useFakeTimers();
    let finish: () => void = () => {};
    let active = 0;
    let maxActive = 0;
    const run = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          active += 1;
          maxActive = Math.max(maxActive, active);
          finish = () => {
            active -= 1;
            resolve();
          };
        }),
    );
    const task = startIntervalTask({ intervalMs: 100, run, onError: vi.fn() });

    await vi.advanceTimersByTimeAsync(1_000);
    expect(run).toHaveBeenCalledTimes(1);

    let stopped = false;
    const stopping = task.stop().then(() => {
      stopped = true;
    });
    await vi.advanceTimersByTimeAsync(0);
    expect(stopped).toBe(false);
    finish();
    await stopping;
    expect(maxActive).toBe(1);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(run).toHaveBeenCalledTimes(1);
  });
});
