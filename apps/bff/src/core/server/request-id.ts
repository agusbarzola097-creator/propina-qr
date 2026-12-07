import { randomUUID } from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import { z } from 'zod';

const requestIdSchema = z.uuid();

/** An id from the caller is kept only when it is a UUID; it ends up in logs and in the api's headers. */
export function requestIdOf(request: IncomingMessage): string {
  const received = request.headers['x-request-id'];
  const parsed = requestIdSchema.safeParse(received);
  return parsed.success ? parsed.data : randomUUID();
}
