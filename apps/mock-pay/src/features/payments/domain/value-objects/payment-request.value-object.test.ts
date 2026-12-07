import { describe, expect, it } from 'vitest';
import { InvalidRequestError } from '../../../../core/errors/app-error.js';
import { PaymentRequest, type PaymentRequestData } from './payment-request.value-object.js';

const data: PaymentRequestData = {
  amount: 200000,
  currency: 'ARS',
  description: 'Propina',
  externalReference: 'ref',
  notificationUrl: 'https://n.test/hook',
  returnUrl: 'https://r.test/back',
};

describe('PaymentRequest.fingerprint', () => {
  it('is stable and changes with any field', () => {
    const fingerprint = PaymentRequest.create(data).fingerprint();
    expect(PaymentRequest.create({ ...data }).fingerprint()).toBe(fingerprint);
    expect(fingerprint).toMatch(/^[0-9a-f]{64}$/);
    for (const change of [
      { amount: 1 },
      { description: 'otra' },
      { externalReference: 'otra' },
      { notificationUrl: 'https://n.test/otra' },
      { returnUrl: 'https://r.test/otra' },
    ]) {
      expect(PaymentRequest.create({ ...data, ...change }).fingerprint()).not.toBe(fingerprint);
    }
  });
});

describe('PaymentRequest.create', () => {
  it('accepts http and https urls', () => {
    expect(() =>
      PaymentRequest.create({ ...data, returnUrl: 'http://r.test:8080/x?a=1' }),
    ).not.toThrow();
  });

  it.each(['http://a:b', 'http://[x', 'https://exa%mple', 'ftp://r.test/x', 'javascript:alert(1)'])(
    'rejects the return url %s naming the field',
    (returnUrl) => {
      expect(() => PaymentRequest.create({ ...data, returnUrl })).toThrow(
        expect.objectContaining({ code: 'invalid_request', param: 'return_url' }),
      );
    },
  );

  it('rejects an unparseable notification url naming the field', () => {
    expect(() => PaymentRequest.create({ ...data, notificationUrl: 'http://a:b' })).toThrow(
      InvalidRequestError,
    );
    expect(() => PaymentRequest.create({ ...data, notificationUrl: 'http://a:b' })).toThrow(
      expect.objectContaining({ param: 'notification_url' }),
    );
  });
});
