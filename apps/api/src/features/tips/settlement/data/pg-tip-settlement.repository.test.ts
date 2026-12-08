import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  createTestDatabase,
  type TestDatabase,
} from '../../../../core/database/pglite-test-database.test-support.js';
import { seedDatabase } from '../../../../seed-database.js';
import { paymentEventsTable } from '../../data/models/payment-event.model.js';
import { tipsTable } from '../../data/models/tip.model.js';
import { insertTipRow } from '../../testing/tip-rows.test-support.js';
import { PgTipSettlementRepository } from './pg-tip-settlement.repository.js';

const NOW = new Date('2026-12-07T15:00:00.000Z');
const MINUTE = 60_000;
const window = (
  overrides: Partial<Parameters<PgTipSettlementRepository['claimForReconciliation']>[0]> = {},
) => ({
  createdBefore: new Date(NOW.getTime() - 15 * MINUTE),
  now: NOW,
  leaseUntil: new Date(NOW.getTime() + MINUTE),
  limit: 50,
  ...overrides,
});
const old = new Date(NOW.getTime() - 20 * MINUTE);

describe('PgTipSettlementRepository', () => {
  let database: TestDatabase;
  let repository: PgTipSettlementRepository;

  beforeAll(async () => {
    database = await createTestDatabase();
    repository = new PgTipSettlementRepository(database.db);
  });
  beforeEach(async () => {
    await database.reset();
    await seedDatabase(database.db, { adminEmail: 'a@example.com', adminPassword: 'password-1' });
  });
  afterAll(() => database.close());

  const rowOf = async (id: string) =>
    (await database.db.select().from(tipsTable).where(eq(tipsTable.id, id)))[0];

  describe('claimForReconciliation', () => {
    it('claims only pending tips older than the threshold', async () => {
      const due = await insertTipRow(database.db, { createdAt: old });
      await insertTipRow(database.db, { createdAt: new Date(NOW.getTime() - 5 * MINUTE) });
      await insertTipRow(database.db, { createdAt: old, status: 'approved' });
      await insertTipRow(database.db, { createdAt: old, status: 'expired' });

      const claimed = await repository.claimForReconciliation(window());
      expect(claimed.map((tip) => tip.id)).toEqual([due]);
    });

    it('leases what it claims: a second claim finds nothing until the lease runs out', async () => {
      const id = await insertTipRow(database.db, { createdAt: old, providerPaymentId: 'pay_1' });

      const first = await repository.claimForReconciliation(window());
      const second = await repository.claimForReconciliation(window());
      expect(first).toEqual([{ id, providerPaymentId: 'pay_1' }]);
      expect(second).toEqual([]);
      expect((await rowOf(id))?.nextReconcileAt).toEqual(new Date(NOW.getTime() + MINUTE));

      const afterLease = new Date(NOW.getTime() + MINUTE);
      expect(await repository.claimForReconciliation(window({ now: afterLease }))).toHaveLength(1);
    });

    it('gives two claims issued together disjoint sets (they run one after the other on a single PGlite connection)', async () => {
      for (let i = 0; i < 6; i += 1) await insertTipRow(database.db, { createdAt: old });

      const [a, b] = await Promise.all([
        repository.claimForReconciliation(window()),
        repository.claimForReconciliation(window()),
      ]);
      const ids = [...a, ...b].map((tip) => tip.id);
      expect(ids).toHaveLength(6);
      expect(new Set(ids).size).toBe(6);
    });

    it('respects the batch limit, oldest first', async () => {
      const oldest = await insertTipRow(database.db, {
        createdAt: new Date(old.getTime() - MINUTE),
      });
      await insertTipRow(database.db, { createdAt: old });

      const claimed = await repository.claimForReconciliation(window({ limit: 1 }));
      expect(claimed.map((tip) => tip.id)).toEqual([oldest]);
    });

    it('sends a tip that was just claimed to the back, so one that keeps failing cannot starve the rest', async () => {
      const failing = await insertTipRow(database.db, {
        createdAt: new Date(old.getTime() - MINUTE),
        providerPaymentId: 'pay_failing',
      });
      const other = await insertTipRow(database.db, { createdAt: old, providerPaymentId: 'pay_2' });
      const claimAt = (minutes: number) =>
        repository.claimForReconciliation(
          window({
            limit: 1,
            now: new Date(NOW.getTime() + minutes * MINUTE),
            leaseUntil: new Date(NOW.getTime() + (minutes + 1) * MINUTE),
          }),
        );

      const order = [...(await claimAt(0)), ...(await claimAt(1)), ...(await claimAt(2))].map(
        (tip) => tip.id,
      );
      expect(order).toEqual([failing, other, failing]);
    });
  });

  describe('recordPaymentEvent', () => {
    const command = (tipId: string, overrides = {}) => ({
      tipId,
      providerPaymentId: 'pay_1',
      providerEventId: 'evt_1',
      type: 'payment.updated' as const,
      payload: { id: 'evt_1' },
      transition: { status: 'approved' as const, paidAt: NOW },
      ...overrides,
    });

    it('stores the event and applies the transition in one go', async () => {
      const id = await insertTipRow(database.db, { createdAt: old });
      expect(await repository.recordPaymentEvent(command(id))).toBe('recorded');
      expect(await rowOf(id)).toMatchObject({
        status: 'approved',
        paidAt: NOW,
        providerPaymentId: 'pay_1',
      });
    });

    it('reports a repeated provider event id as duplicate and changes nothing', async () => {
      const id = await insertTipRow(database.db, { createdAt: old });
      await repository.recordPaymentEvent(command(id, { transition: null }));

      const result = await repository.recordPaymentEvent(command(id));
      expect(result).toBe('duplicate');
      expect(await rowOf(id)).toMatchObject({ status: 'pending' });
      expect(await database.db.select().from(paymentEventsTable)).toHaveLength(1);
    });

    it('does not overwrite a final state even when the caller saw it pending', async () => {
      const id = await insertTipRow(database.db, { createdAt: old, status: 'rejected' });
      const result = await repository.recordPaymentEvent(command(id));

      expect(result).toBe('recorded');
      expect(await rowOf(id)).toMatchObject({ status: 'rejected', paidAt: null });
    });

    it('rolls the event back when the tip update fails', async () => {
      const id = await insertTipRow(database.db, { createdAt: old });
      // paid_at must be set for approved: a transition without it violates the table's check.
      await expect(
        repository.recordPaymentEvent(
          command(id, { transition: { status: 'approved', paidAt: null } }),
        ),
      ).rejects.toThrow();
      expect(await database.db.select().from(paymentEventsTable)).toEqual([]);
      expect(await rowOf(id)).toMatchObject({ status: 'pending' });
    });
  });

  describe('expireWithoutPayment', () => {
    it('expires a pending tip with no payment and nothing else', async () => {
      const bare = await insertTipRow(database.db, { createdAt: old });
      const withPayment = await insertTipRow(database.db, {
        createdAt: old,
        providerPaymentId: 'pay_9',
      });
      const approved = await insertTipRow(database.db, { createdAt: old, status: 'approved' });

      for (const id of [bare, withPayment, approved]) await repository.expireWithoutPayment(id);
      expect((await rowOf(bare))?.status).toBe('expired');
      expect((await rowOf(withPayment))?.status).toBe('pending');
      expect((await rowOf(approved))?.status).toBe('approved');
    });
  });
});
