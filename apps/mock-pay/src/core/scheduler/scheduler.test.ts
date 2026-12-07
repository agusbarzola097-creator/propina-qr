import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createScheduler } from './scheduler.js';

describe('createScheduler', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('does not overlap runs and stop waits for the one in flight', async () => {
    let release: () => void = () => undefined;
    const task = vi.fn(() => new Promise<void>((resolve) => (release = resolve)));
    const scheduler = createScheduler({ intervalMs: 1000, task, onError: vi.fn() });

    scheduler.start();
    await vi.advanceTimersByTimeAsync(3000);
    expect(task).toHaveBeenCalledTimes(1);

    let stopped = false;
    const stopping = scheduler.stop().then(() => (stopped = true));
    await Promise.resolve();
    expect(stopped).toBe(false);
    release();
    await stopping;
    expect(stopped).toBe(true);

    await vi.advanceTimersByTimeAsync(3000);
    expect(task).toHaveBeenCalledTimes(1);
  });

  it('reports a failed run and keeps ticking', async () => {
    const onError = vi.fn();
    const task = vi.fn().mockRejectedValueOnce(new Error('boom')).mockResolvedValue(undefined);
    const scheduler = createScheduler({ intervalMs: 1000, task, onError });

    scheduler.start();
    await vi.advanceTimersByTimeAsync(2000);
    await scheduler.stop();

    expect(onError).toHaveBeenCalledOnce();
    expect(task).toHaveBeenCalledTimes(2);
  });
});
