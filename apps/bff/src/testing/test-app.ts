import type { Writable } from 'node:stream';
import { SESSION_COOKIE_NAME } from '@propina/bff-contract';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../app.js';
import type { AppConfig } from '../core/config/config.js';
import { ADMIN_EMAIL, ADMIN_PASSWORD } from './api-fixtures.js';
import { startFakeApi, type FakeApi } from './fake-api.js';
import { buildTestConfig } from './test-config.js';

export interface TestApp {
  readonly app: FastifyInstance;
  readonly api: FakeApi;
  /** `pq_session=<signed value>`, ready for a Cookie header, from a real login through the fake api. */
  login(): Promise<string>;
  close(): Promise<void>;
}

export async function startTestApp(
  overrides: Partial<AppConfig> = {},
  logStream?: Writable,
): Promise<TestApp> {
  const api = await startFakeApi();
  const app = buildApp(buildTestConfig({ apiInternalUrl: api.url, ...overrides }), logStream);
  await app.ready();
  return {
    app,
    api,
    async login() {
      const response = await app.inject({
        method: 'POST',
        url: '/admin/login',
        payload: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
      });
      const cookie = response.cookies.find((item) => item.name === SESSION_COOKIE_NAME);
      if (!cookie) throw new Error(`Login did not set a session: ${response.body}`);
      return `${cookie.name}=${encodeURIComponent(cookie.value)}`;
    },
    async close() {
      await app.close();
      await api.close();
    },
  };
}
