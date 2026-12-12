import type { ErrorEnvelope } from '@propina/bff-contract';

export const NETWORK_ERROR_CODE = 'UPSTREAM_UNAVAILABLE';
export const INVALID_RESPONSE_CODE = 'INVALID_RESPONSE';
export const UNAUTHENTICATED_CODE = 'UNAUTHENTICATED';

type ErrorDetails = NonNullable<ErrorEnvelope['error']['details']>;

export class BffError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: ErrorDetails;
  readonly retryAfterSeconds: number | undefined;

  constructor(
    status: number,
    code: string,
    options: { details?: ErrorDetails; retryAfterSeconds?: number; message?: string } = {},
  ) {
    super(options.message ?? `${status} ${code}`);
    this.name = 'BffError';
    this.status = status;
    this.code = code;
    this.details = options.details ?? [];
    this.retryAfterSeconds = options.retryAfterSeconds;
  }

  get isUnauthenticated(): boolean {
    return this.status === 401 && this.code === UNAUTHENTICATED_CODE;
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }
}

export function isBffError(error: unknown): error is BffError {
  return error instanceof BffError;
}

export function networkError(): BffError {
  return new BffError(502, NETWORK_ERROR_CODE);
}

/** A missing record (404, or 400 for a malformed id) becomes `undefined`; other failures rethrow. */
export async function orNotFound<T>(read: Promise<T>): Promise<T | undefined> {
  try {
    return await read;
  } catch (error) {
    if (isBffError(error) && (error.isNotFound || error.status === 400)) return undefined;
    throw error;
  }
}
