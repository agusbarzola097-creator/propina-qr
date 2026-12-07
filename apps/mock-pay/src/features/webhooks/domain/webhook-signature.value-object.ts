import { createHmac, timingSafeEqual } from 'node:crypto';

const SIGNATURE_HEX_LENGTH = 64;

export function signBody(secret: string, rawBody: string): string {
  return createHmac('sha256', secret).update(rawBody).digest('hex');
}

// What the contract tells receivers to do; the tests use it as the receiver's side.
export function verifySignature(secret: string, rawBody: string, signature: string): boolean {
  const expected = signBody(secret, rawBody);
  if (signature.length !== SIGNATURE_HEX_LENGTH) return false;
  return timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}
