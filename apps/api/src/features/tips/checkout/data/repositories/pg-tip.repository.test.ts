import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  createTestDatabase,
  type TestDatabase,
} from '../../../../../core/database/pglite-test-database.test-support.js';
import { seedDatabase } from '../../../../../seed-database.js';
import { tipsTable } from '../../../data/models/tip.model.js';
import { insertTipRow } from '../../../testing/tip-rows.test-support.js';
import { PgTipRepository } from './pg-tip.repository.js';

const payment = { providerPaymentId: 'pay_1', checkoutUrl: 'https://mock-pay.test/checkout/pay_1' };

describe('PgTipRepository.attachPayment', () => {
  let database: TestDatabase;
  let repository: PgTipRepository;

  beforeAll(async () => {
    database = await createTestDatabase();
    repository = new PgTipRepository(database.db);
  });
  beforeEach(async () => {
    await database.reset();
    await seedDatabase(database.db, { adminEmail: 'a@example.com', adminPassword: 'password-1' });
  });
  afterAll(() => database.close());

  const rowOf = async (id: string) =>
    (await database.db.select().from(tipsTable).where(eq(tipsTable.id, id)))[0];

  it('stores the checkout on a pending tip without a payment', async () => {
    const id = await insertTipRow(database.db, { createdAt: new Date() });

    expect(await repository.attachPayment(id, payment)).toBe(true);
    expect(await rowOf(id)).toMatchObject({ ...payment, status: 'pending' });
  });

  it('stores nothing on a tip that is no longer pending', async () => {
    const id = await insertTipRow(database.db, { createdAt: new Date(), status: 'expired' });

    expect(await repository.attachPayment(id, payment)).toBe(false);
    expect(await rowOf(id)).toMatchObject({ providerPaymentId: null, checkoutUrl: null });
  });

  it('does not overwrite a different payment, and accepts the same one again', async () => {
    const id = await insertTipRow(database.db, {
      createdAt: new Date(),
      providerPaymentId: 'pay_other',
    });
    expect(await repository.attachPayment(id, payment)).toBe(false);
    expect(await rowOf(id)).toMatchObject({ providerPaymentId: 'pay_other', checkoutUrl: null });

    expect(await repository.attachPayment(id, { ...payment, providerPaymentId: 'pay_other' })).toBe(
      true,
    );
  });
});
