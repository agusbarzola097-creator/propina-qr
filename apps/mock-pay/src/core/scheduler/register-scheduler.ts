import type { FastifyInstance } from 'fastify';
import { createScheduler } from './scheduler.js';

export interface PeriodicJob {
  readonly name: string;
  readonly intervalMs: number;
  readonly run: () => Promise<void>;
}

// Starts once the server is ready and stops, waiting for the run in flight, when the app closes.
export function registerPeriodicJob(app: FastifyInstance, job: PeriodicJob): void {
  const scheduler = createScheduler({
    intervalMs: job.intervalMs,
    task: job.run,
    onError: (error) => app.log.error({ err: error, job: job.name }, 'periodic job failed'),
  });
  app.addHook('onReady', async () => scheduler.start());
  app.addHook('onClose', async () => scheduler.stop());
}
