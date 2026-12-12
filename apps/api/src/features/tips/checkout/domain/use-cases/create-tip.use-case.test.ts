import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FakePaymentProvider } from '../../testing/fake-payment-provider.repository.js';
import { FakeTipRepository } from '../../testing/fake-tip.repository.js';
import { ANA, FakeTipStaffRepository } from '../../testing/fake-tip-staff.repository.js';
import {
  CreateTipUseCase,
  type CreateTipInput,
  type ProviderCallbackUrls,
} from './create-tip.use-case.js';

const callbacks: ProviderCallbackUrls = {
  notificationUrl: 'https://api.test/webhooks/mock-pay',
  returnBaseUrl: 'https://tip.test',
};

const input: CreateTipInput = {
  idempotencyKey: '0b5f2a9e-3c1d-4f7a-9a51-6f0d2b8e4c11',
  publicCode: '7KQ2M9XH4P',
  amountCents: 200_000,
  message: 'Gracias',
};

describe('CreateTipUseCase', () => {
  let tips: FakeTipRepository;
  let provider: FakePaymentProvider;
  let useCase: CreateTipUseCase;

  beforeEach(() => {
    tips = new FakeTipRepository();
    provider = new FakePaymentProvider();
    useCase = new CreateTipUseCase(tips, new FakeTipStaffRepository(), provider, callbacks);
  });

  it('creates a pending tip, one payment and returns the checkout', async () => {
    const output = await useCase.execute(input);

    expect(output.checkoutUrl).toBe(`https://mock-pay.test/checkout/${output.tipId}`);
    expect(provider.requests).toEqual([
      {
        tipId: output.tipId,
        amountCents: 200_000,
        description: 'Propina para Ana Pérez en Bar Central',
        ...callbacks,
      },
    ]);
    expect(tips.tips.get(output.tipId)).toMatchObject({ status: 'pending' });
  });

  it('returns the same tip and does not call the provider again on a replay', async () => {
    const first = await useCase.execute(input);
    const second = await useCase.execute(input);

    expect(second).toEqual(first);
    expect(provider.requests).toHaveLength(1);
    expect(tips.tips.size).toBe(1);
  });

  it('rejects the same key with another body', async () => {
    await useCase.execute(input);
    await expect(useCase.execute({ ...input, amountCents: 300_000 })).rejects.toMatchObject({
      statusCode: 422,
      code: 'IDEMPOTENCY_KEY_REUSED',
    });
  });

  it('retakes a pending tip without checkout after the provider failed', async () => {
    provider.failing = true;
    await expect(useCase.execute(input)).rejects.toMatchObject({
      statusCode: 502,
      code: 'PAYMENT_PROVIDER_UNAVAILABLE',
    });
    expect(tips.tips.size).toBe(1);

    provider.failing = false;
    const output = await useCase.execute(input);
    expect(tips.tips.size).toBe(1);
    expect(output.checkoutUrl).toContain(output.tipId);
  });

  it('answers 409 for a final tip that never got a checkout', async () => {
    provider.failing = true;
    await expect(useCase.execute(input)).rejects.toThrow();
    const [tip] = [...tips.tips.values()];
    if (!tip) throw new Error('tip missing');
    tips.tips.set(tip.id, { ...tip, status: 'expired' });

    provider.failing = false;
    await expect(useCase.execute(input)).rejects.toMatchObject({
      statusCode: 409,
      code: 'TIP_NOT_PAYABLE',
    });
  });

  it('answers 409 and stores no checkout when the tip expired while the provider was answering', async () => {
    provider.beforeReply = async () => {
      for (const [id, tip] of tips.tips) tips.tips.set(id, { ...tip, status: 'expired' });
    };

    await expect(useCase.execute(input)).rejects.toMatchObject({
      statusCode: 409,
      code: 'TIP_NOT_PAYABLE',
    });
    expect([...tips.tips.values()]).toEqual([
      expect.objectContaining({ status: 'expired', checkoutUrl: null, providerPaymentId: null }),
    ]);
  });

  it('cuts the description by code points so an emoji is never split', async () => {
    const staff = new FakeTipStaffRepository();
    vi.spyOn(staff, 'findActiveByPublicCode').mockResolvedValue({
      id: ANA.id,
      restaurantId: ANA.restaurantId,
      displayName: '😀'.repeat(250),
      restaurantName: 'Bar',
    });

    await new CreateTipUseCase(tips, staff, provider, callbacks).execute(input);

    const description = provider.requests[0]?.description ?? '';
    expect(Array.from(description)).toHaveLength(200);
    expect(description).not.toMatch(
      /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/,
    );
  });

  it('resends the first description when the staff member was renamed before the retry', async () => {
    provider.failing = true;
    await expect(useCase.execute(input)).rejects.toThrow();
    provider.failing = false;
    const renamed = new FakeTipStaffRepository();
    vi.spyOn(renamed, 'findActiveByPublicCode').mockResolvedValue({
      ...ANA,
      displayName: 'Ana María Pérez',
      restaurantName: 'Bar Norte',
    });

    await new CreateTipUseCase(tips, renamed, provider, callbacks).execute(input);

    expect(provider.requests).toHaveLength(2);
    expect(provider.requests[1]).toEqual(provider.requests[0]);
    expect(provider.requests[1]?.description).toBe('Propina para Ana Pérez en Bar Central');
  });

  it('falls back to the current data for a tip stored without a snapshot', async () => {
    provider.failing = true;
    await expect(useCase.execute(input)).rejects.toThrow();
    provider.failing = false;
    for (const [id, tip] of tips.tips) tips.tips.set(id, { ...tip, providerRequest: null });
    const renamed = new FakeTipStaffRepository();
    vi.spyOn(renamed, 'findActiveByPublicCode').mockResolvedValue({
      ...ANA,
      displayName: 'Ana María Pérez',
    });

    await new CreateTipUseCase(tips, renamed, provider, callbacks).execute(input);

    expect(provider.requests[1]?.description).toBe('Propina para Ana María Pérez en Bar Central');
  });

  it('still returns the checkout of a tip that is no longer pending', async () => {
    const first = await useCase.execute(input);
    const tip = tips.tips.get(first.tipId);
    if (!tip) throw new Error('tip missing');
    tips.tips.set(tip.id, { ...tip, status: 'approved' });

    expect(await useCase.execute(input)).toEqual(first);
  });

  it('answers 404 for an unknown staff code before looking at the amount', async () => {
    await expect(
      useCase.execute({ ...input, publicCode: 'ZZZZZZZZZZ', amountCents: 1 }),
    ).rejects.toMatchObject({ statusCode: 404, code: 'STAFF_NOT_FOUND' });
  });

  it('answers 422 for an amount outside the range without inserting', async () => {
    await expect(useCase.execute({ ...input, amountCents: 9_999 })).rejects.toMatchObject({
      statusCode: 422,
      code: 'AMOUNT_OUT_OF_RANGE',
    });
    expect(tips.tips.size).toBe(0);
  });
});
