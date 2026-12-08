import { createHmac, timingSafeEqual } from 'node:crypto';

const HEX_SHA256 = /^[0-9a-f]{64}$/i;

// HMAC-SHA256 over the exact bytes received, compared in constant time. Anything that is not
// a 64-digit hex string is rejected first: that also guarantees buffers of equal byte length,
// which timingSafeEqual requires (a multibyte character changes the byte count, not the
// string length).
export function isValidWebhookSignature(
  secret: string,
  rawBody: Buffer,
  signature: string | undefined,
): boolean {
  if (signature === undefined || !HEX_SHA256.test(signature)) return false;
  const expected = createHmac('sha256', secret).update(rawBody).digest();
  return timingSafeEqual(Buffer.from(signature, 'hex'), expected);
}
