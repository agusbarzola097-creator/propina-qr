import type { HealthProbe } from './health.repository.js';

export interface CheckHealthOutput {
  readonly status: 'ok' | 'unavailable';
}

export class CheckHealthUseCase {
  constructor(private readonly probe: HealthProbe) {}

  async execute(): Promise<CheckHealthOutput> {
    try {
      await this.probe.pingDatabase();
      return { status: 'ok' };
    } catch {
      return { status: 'unavailable' };
    }
  }
}
