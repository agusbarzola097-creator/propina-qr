import { describe, expect, it } from 'vitest';
import {
  IdempotencyKeyMissingError,
  IdempotencyKeyReusedError,
  PaymentNotFoundError,
} from '../../../../core/errors/app-error.js';
import { FakePaymentRepository } from '../../testing/fake-payment.repository.js';
import { ConfirmPaymentUseCase } from './confirm-payment.use-case.js';
import { CreatePaymentUseCase, type CreatePaymentInput } from './create-payment.use-case.js';
import { ExpirePaymentsUseCase } from './expire-payments.use-case.js';
import { GetPaymentUseCase } from './get-payment.use-case.js';

const T0 = new Date('2026-12-07T15:00:00.000Z');
const POLICY = { duplicate: false, delaySeconds: 0 };

const input: CreatePaymentInput = {
  idempotencyKey: 'tip-1',
  amount: 200000,
  currency: 'ARS',
  description: 'Propina',
  externalReference: 'ref-1',
  notificationUrl: 'https://n.test/hook',
  returnUrl: 'https://r.test/back',
};

function setup() {
  let now = T0;
  const clock = () => now;
  const repository = new FakePaymentRepository();
  return {
    repository,
    advance: (ms: number) => (now = new Date(now.getTime() + ms)),
    create: new CreatePaymentUseCase(repository, clock, 900),
    get: new GetPaymentUseCase(repository),
    confirm: new ConfirmPaymentUseCase(repository, clock, POLICY),
    expire: new ExpirePaymentsUseCase(repository, clock, POLICY),
  };
}

describe('CreatePaymentUseCase', () => {
  it('creates a pending payment that expires after the TTL', async () => {
    const { create } = setup();
    const { payment, replayed } = await create.execute(input);
    expect(replayed).toBe(false);
    expect(payment).toMatchObject({ status: 'pending', amount: 200000 });
    expect(payment.expiresAt).toEqual(new Date(T0.getTime() + 900_000));
  });

  it('replays the same payment for the same key and body', async () => {
    const { create } = setup();
    const first = await create.execute(input);
    const second = await create.execute(input);
    expect(second.replayed).toBe(true);
    expect(second.payment.id).toBe(first.payment.id);
  });

  it('refuses the same key with another body', async () => {
    const { create } = setup();
    await create.execute(input);
    await expect(create.execute({ ...input, amount: 1 })).rejects.toThrow(
      IdempotencyKeyReusedError,
    );
  });

  it('requires an idempotency key', async () => {
    const { create } = setup();
    await expect(create.execute({ ...input, idempotencyKey: undefined })).rejects.toThrow(
      IdempotencyKeyMissingError,
    );
  });
});

describe('CreatePaymentUseCase url validation', () => {
  it('refuses a url that does not parse, before storing anything', async () => {
    const { create, repository } = setup();
    await expect(create.execute({ ...input, returnUrl: 'http://a:b' })).rejects.toThrow(
      expect.objectContaining({ code: 'invalid_request', param: 'return_url' }),
    );
    expect(repository.payments.size).toBe(0);
  });
});

describe('GetPaymentUseCase', () => {
  it('treats an id too long to exist as not found', async () => {
    const { get, confirm } = setup();
    const paymentId = 'x'.repeat(65);
    await expect(get.execute({ paymentId })).rejects.toThrow(PaymentNotFoundError);
    await expect(confirm.execute({ paymentId, action: 'approve' })).rejects.toThrow(
      PaymentNotFoundError,
    );
  });

  it('throws for an unknown id', async () => {
    await expect(setup().get.execute({ paymentId: 'pay_nope' })).rejects.toThrow(
      PaymentNotFoundError,
    );
  });
});

describe('ConfirmPaymentUseCase', () => {
  it('approves a pending payment and writes one notification', async () => {
    const { create, confirm, repository } = setup();
    const { payment } = await create.execute(input);

    const result = await confirm.execute({ paymentId: payment.id, action: 'approve' });

    expect(result.payment.status).toBe('approved');
    expect(repository.notifications).toHaveLength(1);
  });

  it('changes nothing on leave_pending or on a repeated confirmation', async () => {
    const { create, confirm, repository } = setup();
    const { payment } = await create.execute(input);

    await confirm.execute({ paymentId: payment.id, action: 'leave_pending' });
    expect(repository.notifications).toHaveLength(0);

    await confirm.execute({ paymentId: payment.id, action: 'approve' });
    const again = await confirm.execute({ paymentId: payment.id, action: 'reject' });
    expect(again.payment.status).toBe('approved');
    expect(repository.notifications).toHaveLength(1);
  });

  it('expires a lapsed payment instead of approving it', async () => {
    const { create, confirm, advance } = setup();
    const { payment } = await create.execute(input);
    advance(900_000);
    const result = await confirm.execute({ paymentId: payment.id, action: 'approve' });
    expect(result.payment.status).toBe('expired');
  });
});

describe('ExpirePaymentsUseCase', () => {
  it('expires only the payments whose time is up', async () => {
    const { create, expire, advance, repository } = setup();
    const old = await create.execute(input);
    advance(600_000);
    const fresh = await create.execute({ ...input, idempotencyKey: 'tip-2' });
    advance(300_000);

    await expect(expire.execute()).resolves.toEqual({ expired: 1 });

    expect(repository.payments.get(old.payment.id)?.status).toBe('expired');
    expect(repository.payments.get(fresh.payment.id)?.status).toBe('pending');
    expect(repository.notifications).toHaveLength(1);
  });
});
