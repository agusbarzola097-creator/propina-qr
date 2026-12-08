import { errorEnvelopeSchema } from '@propina/bff-contract';
import { BffError, INVALID_RESPONSE_CODE } from './error';

/** The part of a Zod schema the transport needs, so the app doesn't depend on Zod directly. */
export interface ResponseSchema<T> {
  safeParse(data: unknown): { success: true; data: T } | { success: false };
}

function parseRetryAfter(response: Response): number | undefined {
  const seconds = Number(response.headers.get('retry-after'));
  return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : undefined;
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

async function toError(response: Response): Promise<BffError> {
  const envelope = errorEnvelopeSchema.safeParse(await readJson(response));
  const retryAfterSeconds = parseRetryAfter(response);
  if (!envelope.success)
    return new BffError(response.status, 'INTERNAL_ERROR', { retryAfterSeconds });
  const { code, message, details } = envelope.data.error;
  return new BffError(response.status, code, { details, message, retryAfterSeconds });
}

/** Validates a bff response against its contract schema; any failure becomes a BffError. */
export async function parseResponse<T>(response: Response, schema: ResponseSchema<T>): Promise<T> {
  if (!response.ok) throw await toError(response);
  const parsed = schema.safeParse(await readJson(response));
  if (!parsed.success) throw new BffError(502, INVALID_RESPONSE_CODE);
  return parsed.data;
}

export async function expectNoContent(response: Response): Promise<void> {
  if (!response.ok) throw await toError(response);
}
