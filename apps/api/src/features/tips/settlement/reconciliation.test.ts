import type { FastifyInstance } from 'fastify';
import { eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../../../app.js';
import { buildTestConfig } from '../../../app.test-support.js';
import {
  createTestDatabase,
  type TestDatabase,
} from '../../../core/database/pglite-test-database.test-support.js';
import { seedDatabase } from '../../../seed-database.js';
import { paymentEventsTable } from '../data/models/payment-event.model.js';
import { tipsTable } from '../data/models/tip.model.js';
import { tuningFromConfig } from '../create-tips.js';
import { FakeMockPay } from '../testing/fake-mock-pay.test-support.js';
import { insertTipRow } from '../testing/tip-rows.test-support.js';

const LONG_LEASE_MS = 10_000;
const FAST_INTERVAL_MS = 20;
const DAY_MS = 24 * 60 * 60 * 1_000;

// The scheduler runs inside the app, as in production; the interval and the threshold are
// shortened through the same options, so nothing here waits for a minute.
describe('reconciliation, run by the app', () => {
  let database: TestDatabase;
  let mockPay: FakeMockPay;
  const apps: FastifyInstance[] = [];

  beforeAll(async () => {
    database = await createTestDatabase();
    mockPay = await FakeMockPay.start();
  });
  beforeEach(async () => {
    await database.reset();
    await seedDatabase(database.db, { adminEmail: 'a@example.com', adminPassword: 'password-1' });
    mockPay.requests.length = 0;
    mockPay.payments.clear();
    mockPay.mode = 'up';
  });
  afterEach(async () => {
    await Promise.all(apps.splice(0).map((app) => app.close()));
  });
  afterAll(async () => {
    await mockPay.close();
    await database.close();
  });

  async function startInstance(thresholdMs = 0): Promise<FastifyInstance> {
    const config = buildTestConfig({ mockPayApiUrl: mockPay.url });
    const app = buildApp({
      config,
      db: database.db,
      tuning: {
        ...tuningFromConfig(config),
        reconciliation: {
          intervalMs: FAST_INTERVAL_MS,
          thresholdMs,
          leaseMs: LONG_LEASE_MS,
          batchSize: 50,
        },
      },
    });
    apps.push(app);
    await app.ready();
    return app;
  }

  const tipRow = async (id: string) =>
    (await database.db.select().from(tipsTable).where(eq(tipsTable.id, id)))[0];

  function registerPayment(id: string, status: 'pending' | 'approved' | 'rejected' | 'expired') {
    mockPay.payments.set(id, {
      id,
      status,
      checkout_url: `${mockPay.url}/checkout/${id}`,
      external_reference: 'tip',
    });
  }

  it('moves an overdue pending tip to the provider state and records the event', async () => {
    registerPayment('pay_approvedAAAAAAAAAAAAAAA', 'approved');
    const id = await insertTipRow(database.db, {
      createdAt: new Date(Date.now() - DAY_MS),
      providerPaymentId: 'pay_approvedAAAAAAAAAAAAAAA',
    });

    await startInstance();
    await vi.waitFor(async () => expect((await tipRow(id))?.status).toBe('approved'));

    expect((await tipRow(id))?.paidAt).toBeInstanceOf(Date);
    const [event] = await database.db.select().from(paymentEventsTable);
    expect(event).toMatchObject({
      tipId: id,
      type: 'reconciliation',
      providerEventId: 'reconcile:pay_approvedAAAAAAAAAAAAAAA:approved',
    });
  });

  it('expires an overdue tip that never got a payment', async () => {
    const id = await insertTipRow(database.db, { createdAt: new Date(Date.now() - DAY_MS) });
    await startInstance();
    await vi.waitFor(async () => expect((await tipRow(id))?.status).toBe('expired'));
    expect(mockPay.requests).toEqual([]);
  });

  it('does not overwrite a final state, and does not even ask the provider about it', async () => {
    registerPayment('pay_rejectedAAAAAAAAAAAAAAA', 'rejected');
    const approved = await insertTipRow(database.db, {
      createdAt: new Date(Date.now() - DAY_MS),
      status: 'approved',
      providerPaymentId: 'pay_rejectedAAAAAAAAAAAAAAA',
    });
    // A second, pending tip as the signal that the instance has gone through a run.
    registerPayment('pay_expiredAAAAAAAAAAAAAAAA', 'expired');
    const pending = await insertTipRow(database.db, {
      createdAt: new Date(Date.now() - DAY_MS),
      providerPaymentId: 'pay_expiredAAAAAAAAAAAAAAAA',
    });

    await startInstance();
    await vi.waitFor(async () => expect((await tipRow(pending))?.status).toBe('expired'));

    expect(await tipRow(approved)).toMatchObject({ status: 'approved' });
    expect(mockPay.requests.map((request) => request.path)).toEqual([
      '/v1/payments/pay_expiredAAAAAAAAAAAAAAAA',
    ]);
  });

  it('takes its interval and threshold from the configuration when no tuning is given', async () => {
    registerPayment('pay_configuredAAAAAAAAAAAAA', 'approved');
    const overdue = await insertTipRow(database.db, {
      createdAt: new Date(Date.now() - 2 * 60 * 1_000),
      providerPaymentId: 'pay_configuredAAAAAAAAAAAAA',
    });
    registerPayment('pay_tooYoungAAAAAAAAAAAAAAA', 'approved');
    const young = await insertTipRow(database.db, {
      createdAt: new Date(),
      providerPaymentId: 'pay_tooYoungAAAAAAAAAAAAAAA',
    });

    const app = buildApp({
      config: buildTestConfig({
        mockPayApiUrl: mockPay.url,
        reconcileIntervalSeconds: 1,
        reconcilePendingAfterSeconds: 60,
      }),
      db: database.db,
    });
    apps.push(app);
    await app.ready();
    await vi.waitFor(async () => expect((await tipRow(overdue))?.status).toBe('approved'), {
      timeout: 5_000,
    });

    expect(await tipRow(young)).toMatchObject({ status: 'pending' });
  });

  it('leaves a tip younger than the threshold alone', async () => {
    registerPayment('pay_youngAAAAAAAAAAAAAAAAAA', 'approved');
    const young = await insertTipRow(database.db, {
      createdAt: new Date(),
      providerPaymentId: 'pay_youngAAAAAAAAAAAAAAAAAA',
    });
    registerPayment('pay_oldAAAAAAAAAAAAAAAAAAAA', 'approved');
    const overdue = await insertTipRow(database.db, {
      createdAt: new Date(Date.now() - DAY_MS),
      providerPaymentId: 'pay_oldAAAAAAAAAAAAAAAAAAAA',
    });

    await startInstance(60 * 60 * 1_000);
    await vi.waitFor(async () => expect((await tipRow(overdue))?.status).toBe('approved'));
    expect((await tipRow(young))?.status).toBe('pending');
  });

  it('asks the provider once for a still-pending payment while the lease holds, with several instances sharing one connection', async () => {
    registerPayment('pay_stillPendingAAAAAAAAAAA', 'pending');
    const id = await insertTipRow(database.db, {
      createdAt: new Date(Date.now() - DAY_MS),
      providerPaymentId: 'pay_stillPendingAAAAAAAAAAA',
    });

    await Promise.all([startInstance(), startInstance(), startInstance()]);
    await vi.waitFor(() => expect(mockPay.requests.length).toBeGreaterThan(0));
    // Several intervals go by while the lease holds.
    await new Promise((resolve) => setTimeout(resolve, FAST_INTERVAL_MS * 10));

    expect(mockPay.requests).toHaveLength(1);
    expect((await tipRow(id))?.status).toBe('pending');
    expect((await tipRow(id))?.nextReconcileAt).toBeInstanceOf(Date);
  });

  it('keeps going when the provider is down, and retries once the lease runs out', async () => {
    registerPayment('pay_flakyAAAAAAAAAAAAAAAAAA', 'approved');
    const id = await insertTipRow(database.db, {
      createdAt: new Date(Date.now() - DAY_MS),
      providerPaymentId: 'pay_flakyAAAAAAAAAAAAAAAAAA',
    });
    mockPay.mode = 'down';
    await startInstance();
    await vi.waitFor(() => expect(mockPay.requests.length).toBeGreaterThan(0));
    expect((await tipRow(id))?.status).toBe('pending');

    mockPay.mode = 'up';
    await database.db.update(tipsTable).set({ nextReconcileAt: new Date(Date.now() - 1_000) });
    await vi.waitFor(async () => expect((await tipRow(id))?.status).toBe('approved'));
  });
});
