import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  createTestDatabase,
  type TestDatabase,
} from '../../../../../core/database/pglite-test-database.test-support.js';
import { seedDatabase } from '../../../../../seed-database.js';
import { tipsTable } from '../../../data/models/tip.model.js';
import { SEED_RESTAURANTS } from '../../../../restaurants/domain/seed-restaurants.reference.js';
import { SEED_STAFF } from '../../../../staff/domain/seed-staff.reference.js';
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

describe('PgTipRepository provider request snapshot', () => {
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

  const newTip = {
    staffId: SEED_STAFF[0]?.id ?? '',
    restaurantId: SEED_RESTAURANTS[0]?.id ?? '',
    amountCents: 200_000,
    message: null,
    payerName: null,
    idempotencyKey: 'key-1',
    requestFingerprint: 'fingerprint',
    providerRequest: {
      description: 'Propina para Ana en Bar',
      notificationUrl: 'https://api.test/webhooks/mock-pay',
      returnBaseUrl: 'https://tip.test',
    },
  };

  it('stores the snapshot on insert and returns it on the next lookup', async () => {
    const inserted = await repository.insertPending(newTip);

    expect(inserted?.providerRequest).toEqual(newTip.providerRequest);
    expect((await repository.findByIdempotencyKey('key-1'))?.providerRequest).toEqual(
      newTip.providerRequest,
    );
  });

  it('reads a row created before the snapshot as a tip without one', async () => {
    const id = await insertTipRow(database.db, { createdAt: new Date() });
    const [row] = await database.db.select().from(tipsTable).where(eq(tipsTable.id, id));

    expect(row?.providerDescription).toBeNull();
    const tip = await repository.findByIdempotencyKey(row?.idempotencyKey ?? '');
    expect(tip?.providerRequest).toBeNull();
  });
});
