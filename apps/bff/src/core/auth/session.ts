import { adminSchema } from '@propina/bff-contract';
import { z } from 'zod';

export const sessionSchema = z.object({
  sub: adminSchema.shape.id,
  email: z.string(),
  role: z.literal('admin'),
  exp: z.number().int(),
});

export type Session = z.infer<typeof sessionSchema>;

const MS_PER_SECOND = 1000;

export const nowInSeconds = (): number => Math.floor(Date.now() / MS_PER_SECOND);

export function encodeSession(session: Session): string {
  return Buffer.from(JSON.stringify(session)).toString('base64url');
}

/**
 * The cookie signature was already checked; this reads the payload and enforces the absolute expiry.
 * A lifetime beyond the configured TTL is rejected too: such a cookie was not issued by this config.
 */
export function decodeSession(
  raw: string,
  maxTtlSeconds: number,
  now: number = nowInSeconds(),
): Session | undefined {
  try {
    const parsed = sessionSchema.safeParse(
      JSON.parse(Buffer.from(raw, 'base64url').toString('utf8')),
    );
    if (!parsed.success) return undefined;
    const remaining = parsed.data.exp - now;
    return remaining > 0 && remaining <= maxTtlSeconds ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}
