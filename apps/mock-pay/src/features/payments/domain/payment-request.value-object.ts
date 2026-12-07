import { createHash, randomBytes } from 'node:crypto';
import { IdempotencyKeyMissingError } from '../../../core/errors/app-error.js';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const ID_LENGTH = 24;
// Bytes at or above this would make the modulo favour the first characters.
const UNBIASED_BYTE_LIMIT = 248;
const IDEMPOTENCY_KEY_PATTERN = /^[\x20-\x7E]{1,255}$/;

export interface PaymentRequest {
  readonly amount: number;
  readonly currency: 'ARS';
  readonly description: string;
  readonly externalReference: string;
  readonly notificationUrl: string;
  readonly returnUrl: string;
}

function randomAlphanumeric(length: number): string {
  let out = '';
  while (out.length < length) {
    for (const byte of randomBytes(length * 2)) {
      if (byte >= UNBIASED_BYTE_LIMIT || out.length === length) continue;
      out += ALPHABET[byte % ALPHABET.length];
    }
  }
  return out;
}

export const generatePaymentId = () => `pay_${randomAlphanumeric(ID_LENGTH)}`;
export const generateEventId = () => `evt_${randomAlphanumeric(ID_LENGTH)}`;

export function parseIdempotencyKey(raw: string | undefined): string {
  if (raw === undefined || !IDEMPOTENCY_KEY_PATTERN.test(raw)) {
    throw new IdempotencyKeyMissingError();
  }
  return raw;
}

// Fixed field order, so the same request always hashes the same.
export function fingerprintOf(request: PaymentRequest): string {
  const canonical = JSON.stringify([
    request.amount,
    request.currency,
    request.description,
    request.externalReference,
    request.notificationUrl,
    request.returnUrl,
  ]);
  return createHash('sha256').update(canonical).digest('hex');
}
