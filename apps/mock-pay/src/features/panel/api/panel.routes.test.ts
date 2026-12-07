import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  authHeaders,
  createTestApp,
  paymentBody,
  type TestApp,
} from '../../../testing/test-app.js';

const basic = (user: string, password: string) =>
  `Basic ${Buffer.from(`${user}:${password}`).toString('base64')}`;

describe('panel with a password', () => {
  let t: TestApp;
  beforeAll(
    async () => (t = await createTestApp({ panelPassword: 's3cret', webhookDelaySeconds: 30 })),
  );
  afterAll(() => t.close());
  beforeEach(() => t.reset());

  it('answers 401 with a Basic challenge without credentials or with wrong ones', async () => {
    for (const authorization of [
      undefined,
      basic('admin', 'wrong'),
      basic('root', 's3cret'),
      'Basic !!!',
    ]) {
      const response = await t.app.inject({
        method: 'GET',
        url: '/panel',
        headers: authorization ? { authorization } : {},
      });
      expect(response.statusCode).toBe(401);
      expect(response.headers['www-authenticate']).toContain('Basic');
      expect(response.body).not.toContain('Pagos');
    }
  });

  it('lists payments, deliveries and the active modes', async () => {
    const created = await t.app.inject({
      method: 'POST',
      url: '/v1/payments',
      headers: authHeaders('key-1'),
      payload: paymentBody({ external_reference: '<b>ref</b>' }),
    });
    await t.app.inject({
      method: 'POST',
      url: `/checkout/${created.json().id}/confirm`,
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      payload: 'action=approve',
    });

    const response = await t.app.inject({
      method: 'GET',
      url: '/panel',
      headers: { authorization: basic('admin', 's3cret') },
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toContain(created.json().id);
    expect(response.body).toContain('$ 2.000,00');
    expect(response.body).toContain('Webhook duplicado: no');
    expect(response.body).toContain('Demora: 30 s');
    expect(response.body).toContain('class="pn-st approved"');
    expect(response.body).toContain('class="pn-st pending"');
    expect(response.body).toContain('&lt;b&gt;ref&lt;/b&gt;');
    expect(response.body.match(/<h1[ >]/g)).toHaveLength(1);
  });
});

describe('panel without a password', () => {
  let t: TestApp;
  beforeAll(async () => (t = await createTestApp({ panelPassword: '' })));
  afterAll(() => t.close());

  it('is open', async () => {
    const response = await t.app.inject({ method: 'GET', url: '/panel' });
    expect(response.statusCode).toBe(200);
  });
});
