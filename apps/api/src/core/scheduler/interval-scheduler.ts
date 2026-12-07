export interface IntervalTaskOptions {
  readonly intervalMs: number;
  readonly run: () => Promise<void>;
  readonly onError: (error: unknown) => void;
}

export interface IntervalTask {
  /** Resolves once the run in flight, if any, has finished. */
  stop(): Promise<void>;
}

// A timeout chain rather than setInterval: the next run is scheduled after the previous one
// ends, so two runs of the same task never overlap in one process.
export function startIntervalTask({ intervalMs, run, onError }: IntervalTaskOptions): IntervalTask {
  let stopped = false;
  let timer: NodeJS.Timeout | undefined;
  let inFlight: Promise<void> = Promise.resolve();

  const schedule = (): void => {
    if (stopped) return;
    timer = setTimeout(() => {
      inFlight = run().catch(onError).finally(schedule);
    }, intervalMs);
    timer.unref();
  };
  schedule();

  return {
    stop: async () => {
      stopped = true;
      clearTimeout(timer);
      await inFlight;
    },
  };
}
