import type { CheckHealthUseCase } from '../domain/check-health.use-case.js';

export class HealthController {
  constructor(private readonly checkHealth: CheckHealthUseCase) {}

  async check() {
    const { database } = await this.checkHealth.execute();
    return database === 'up'
      ? { statusCode: 200 as const, body: { status: 'ok' as const } }
      : { statusCode: 503 as const, body: { status: 'unavailable' as const } };
  }
}
