import { createHmac, timingSafeEqual } from 'node:crypto';

// HMAC-SHA256 over the exact bytes received, compared in constant time. timingSafeEqual
// throws on buffers of different length, so the length is checked first.
export function isValidWebhookSignature(
  secret: string,
  rawBody: Buffer,
  signature: string | undefined,
): boolean {
  if (signature === undefined) return false;
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  if (signature.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}
