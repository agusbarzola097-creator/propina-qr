import { createHash, timingSafeEqual } from 'node:crypto';

// Hashing first gives both sides the same length, so the comparison leaks neither content nor length.
const digest = (value: string) => createHash('sha256').update(value).digest();

export function safeEqual(a: string, b: string): boolean {
  return timingSafeEqual(digest(a), digest(b));
}
