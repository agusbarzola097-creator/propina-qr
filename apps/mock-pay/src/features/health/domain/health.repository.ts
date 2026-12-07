export interface HealthProbe {
  /** Resolves when the database answers, rejects when it does not. */
  pingDatabase(): Promise<void>;
}
