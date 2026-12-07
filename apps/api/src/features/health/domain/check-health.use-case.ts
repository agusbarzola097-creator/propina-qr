import type { DatabaseHealthRepository } from './database-health.repository.js';

export interface CheckHealthOutput {
  readonly database: 'up' | 'down';
}

// A down database is a normal answer for a health probe, not an error to relay.
export class CheckHealthUseCase {
  constructor(private readonly database: DatabaseHealthRepository) {}

  async execute(): Promise<CheckHealthOutput> {
    try {
      await this.database.ping();
      return { database: 'up' };
    } catch {
      return { database: 'down' };
    }
  }
}
