import { randomBytes } from 'node:crypto';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const ID_LENGTH = 24;
const PAYMENT_PREFIX = 'pay_';
const EVENT_PREFIX = 'evt_';
// Bytes at or above this would make the modulo favour the first characters.
const UNBIASED_BYTE_LIMIT = 248;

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

export const generatePaymentId = () => `${PAYMENT_PREFIX}${randomAlphanumeric(ID_LENGTH)}`;
export const generateEventId = () => `${EVENT_PREFIX}${randomAlphanumeric(ID_LENGTH)}`;

// An id this long cannot exist, so a lookup with it is a not-found without touching the database.
export const MAX_PAYMENT_ID_LENGTH = 64;
export const canBePaymentId = (value: string) => value.length <= MAX_PAYMENT_ID_LENGTH;
