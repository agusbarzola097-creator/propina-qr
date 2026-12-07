import { describe, expect, it } from 'vitest';
import { CheckHealthUseCase } from './check-health.use-case.js';

describe('CheckHealthUseCase', () => {
  it('reports ok when the probe answers and unavailable when it throws', async () => {
    await expect(
      new CheckHealthUseCase({ pingDatabase: async () => undefined }).execute(),
    ).resolves.toEqual({
      status: 'ok',
    });
    const failing = new CheckHealthUseCase({
      pingDatabase: async () => {
        throw new Error('down');
      },
    });
    await expect(failing.execute()).resolves.toEqual({ status: 'unavailable' });
  });
});
