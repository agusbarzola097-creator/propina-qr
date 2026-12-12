import { DrizzleQueryError } from 'drizzle-orm';
import type { AppConfig } from '../config/config.js';

const REDACTED_HEADERS = [
  'authorization',
  'cookie',
  'set-cookie',
  'x-internal-token',
  'x-mockpay-signature',
  'idempotency-key',
];

interface DriverError {
  readonly name?: string;
  readonly message?: string;
  readonly code?: string;
  readonly stack?: string;
}

export interface CauseSummary {
  readonly name?: string;
  readonly code?: string;
}

const MAX_CAUSE_DEPTH = 3;

// Only name and code of each cause: a cause's message can quote a URL or a payload. The depth
// bound keeps a cyclic or very long chain from growing the log line.
export function summarizeCauses(error: unknown): CauseSummary[] {
  const causes: CauseSummary[] = [];
  let current = error instanceof Error ? error.cause : undefined;
  while (current !== undefined && current !== null && causes.length < MAX_CAUSE_DEPTH) {
    const { name, code } = current as { name?: unknown; code?: unknown };
    causes.push({
      ...(typeof name === 'string' ? { name } : {}),
      ...(typeof code === 'string' ? { code } : {}),
    });
    current = current instanceof Error ? current.cause : undefined;
  }
  return causes;
}

// The shape pino's `err` serializer slot expects, plus whatever else is worth keeping.
export interface SerializedError extends Record<string, unknown> {
  type: string;
  message: string;
  stack: string;
}

// DrizzleQueryError's message and stack embed the bound params (an admin email, a password
// hash), so only the query text and the driver's own error are logged.
export function serializeError(error: unknown): SerializedError {
  if (error instanceof DrizzleQueryError) {
    const cause = error.cause as DriverError | undefined;
    return {
      type: error.name,
      message: cause?.message ?? 'query failed',
      stack: cause?.stack ?? '',
      query: error.query,
      code: cause?.code,
    };
  }
  if (error instanceof Error) {
    const causes = summarizeCauses(error);
    return {
      type: error.name,
      message: error.message,
      stack: error.stack ?? '',
      ...(causes.length > 0 ? { causes } : {}),
    };
  }
  return { type: 'NonError', message: String(error), stack: '' };
}

type LogMethod = (...args: unknown[]) => void;

// pino copies a bare Error's message into `msg`, past the `err` serializer, so a call like
// `log.error(error)` is rewritten to `log.error({ err: error }, message)`.
function logMethod(this: unknown, args: unknown[], method: LogMethod): void {
  const [first, ...rest] = args;
  if (!(first instanceof Error)) return method.apply(this, args);
  const message = typeof rest[0] === 'string' ? rest : ['error logged without a message'];
  method.apply(this, [{ err: first }, ...message]);
}

export function buildLoggerOptions(config: Pick<AppConfig, 'logLevel'>) {
  return {
    level: config.logLevel,
    serializers: { err: serializeError },
    hooks: { logMethod },
    redact: {
      paths: [
        ...REDACTED_HEADERS.flatMap((header) => [
          `req.headers["${header}"]`,
          `res.headers["${header}"]`,
        ]),
        '*.password',
      ],
      censor: '[redacted]',
    },
  };
}
