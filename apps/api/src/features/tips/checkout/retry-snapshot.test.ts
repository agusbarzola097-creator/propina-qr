import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  createTestDatabase,
  type TestDatabase,
} from '../../../core/database/pglite-test-database.test-support.js';
import { seedDatabase } from '../../../seed-database.js';
import { tipsTable } from '../data/models/tip.model.js';
import { staffTable } from '../../staff/data/staff.model.js';
import { SEED_STAFF } from '../../staff/domain/seed-staff.reference.js';
import { FAKE_MOCK_PAY_API_KEY, FakeMockPay } from '../testing/fake-mock-pay.test-support.js';
import { HttpPaymentProviderClient } from './data/http-payment-provider.client.js';
import { PgTipStaffRepository } from './data/repositories/pg-tip-staff.repository.js';
import { PgTipRepository } from './data/repositories/pg-tip.repository.js';
import {
  CreateTipUseCase,
  type CreateTipInput,
  type ProviderCallbackUrls,
} from './domain/use-cases/create-tip.use-case.js';

const input: CreateTipInput = {
  idempotencyKey: '0b5f2a9e-3c1d-4f7a-9a51-6f0d2b8e4c11',
  publicCode: SEED_STAFF[0]?.publicCode ?? '',
  amountCents: 200_000,
};
const firstUrls: ProviderCallbackUrls = {
  notificationUrl: 'https://api.one.test/webhooks/mock-pay',
  returnBaseUrl: 'https://tip.one.test',
};
const movedUrls: ProviderCallbackUrls = {
  notificationUrl: 'https://api.two.test/webhooks/mock-pay',
  returnBaseUrl: 'https://tip.two.test',
};

// Real repositories on PGlite and the real HTTP client against FakeMockPay, which
// fingerprints the request like mock-pay: any field that differs on a retry answers 422.
describe('payment retry after the data or the config changed', () => {
  let database: TestDatabase;
  let mockPay: FakeMockPay;

  beforeAll(async () => {
    database = await createTestDatabase();
    mockPay = await FakeMockPay.start();
  });
  beforeEach(async () => {
    await database.reset();
    await seedDatabase(database.db, { adminEmail: 'a@example.com', adminPassword: 'password-1' });
    mockPay.requests.length = 0;
    mockPay.payments.clear();
  });
  afterAll(async () => {
    await database.close();
    await mockPay.close();
  });

  const useCase = (callbacks: ProviderCallbackUrls) => {
    const client = new HttpPaymentProviderClient(
      { apiUrl: mockPay.url, apiKey: FAKE_MOCK_PAY_API_KEY, timeoutMs: 300 },
      { error: () => undefined },
    );
    return new CreateTipUseCase(
      new PgTipRepository(database.db),
      new PgTipStaffRepository(database.db),
      client,
      callbacks,
    );
  };

  it('sends the same description after the staff member is renamed', async () => {
    const first = await useCase(firstUrls).execute(input);
    const [sent] = mockPay.requests;
    await database.db
      .update(staffTable)
      .set({ displayName: 'Otro Nombre' })
      .where(eq(staffTable.publicCode, input.publicCode));
    // Dropping the stored checkout models a lost answer: the retry must call mock-pay again.
    await database.db.update(tipsTable).set({ checkoutUrl: null, providerPaymentId: null });

    const retry = await useCase(firstUrls).execute(input);

    expect(mockPay.requests).toHaveLength(2);
    expect(mockPay.requests[1]?.body).toEqual(sent?.body);
    expect(retry.tipId).toBe(first.tipId);
    expect(retry.checkoutUrl).toBe(first.checkoutUrl);
  });

  it('sends the same URLs after the configuration changed', async () => {
    const first = await useCase(firstUrls).execute(input);
    const [sent] = mockPay.requests;
    await database.db.update(tipsTable).set({ checkoutUrl: null, providerPaymentId: null });

    const retry = await useCase(movedUrls).execute(input);

    expect(mockPay.requests[1]?.body).toEqual(sent?.body);
    expect(mockPay.requests[1]?.body).toMatchObject({
      notification_url: firstUrls.notificationUrl,
      return_url: `${firstUrls.returnBaseUrl}/resultado/${first.tipId}`,
    });
    expect(retry.checkoutUrl).toBe(first.checkoutUrl);
  });

  it('keeps the old behaviour for a tip stored without a snapshot', async () => {
    await useCase(firstUrls).execute(input);
    await database.db.update(tipsTable).set({
      checkoutUrl: null,
      providerPaymentId: null,
      providerDescription: null,
      providerNotificationUrl: null,
      providerReturnBaseUrl: null,
    });

    // With nothing stored, the retry is rebuilt from the current configuration; mock-pay may
    // then refuse the changed body, which is the behaviour before the snapshot existed.
    await useCase(movedUrls)
      .execute(input)
      .catch(() => undefined);

    expect(mockPay.requests).toHaveLength(2);
    expect(mockPay.requests[1]?.body).toMatchObject({
      notification_url: movedUrls.notificationUrl,
    });
  });
});
